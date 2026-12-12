const request = require('supertest');
const { createApp } = require('../src/app');

describe('Bookings API (/api/bookings)', () => {
  let app;
  let userToken;
  let otherUserToken;
  let eventId;
  let soldOutEventId;

  beforeEach(async () => {
    app = createApp({ dbPath: ':memory:', seed: true });

    const u1 = await request(app)
      .post('/api/auth/register')
      .send({ email: 'cinema@example.com', password: 'Password123!', role: 'user' });
    userToken = u1.body.token;

    const u2 = await request(app)
      .post('/api/auth/register')
      .send({ email: 'other@example.com', password: 'Password123!', role: 'user' });
    otherUserToken = u2.body.token;

    const eventsRes = await request(app).get('/api/events');
    eventId = eventsRes.body.events[0].id; // Midnight 35mm: Velvet Dreams (28 available, $45)
    soldOutEventId = eventsRes.body.events[3].id; // Cult Film Poster (0 available)
  });

  afterEach(() => {
    if (app && app.locals && app.locals.db) {
      app.locals.db.close();
    }
  });

  it('rejects unauthenticated access to bookings endpoints', async () => {
    const listRes = await request(app).get('/api/bookings');
    expect(listRes.status).toBe(401);

    const createRes = await request(app)
      .post('/api/bookings')
      .send({ eventId, seats: ['A1'] });
    expect(createRes.status).toBe(401);
  });

  it('creates a booking, decrements seats_available, and marks seats occupied', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId, seats: ['A1', 'A2'] });

    expect(res.status).toBe(201);
    expect(res.body.booking).toMatchObject({
      tickets: 2,
      totalPrice: 90,
      status: 'confirmed',
      seats: ['A1', 'A2'],
    });
    expect(res.body.booking.reference).toMatch(/^VR-/);
    expect(res.body.event.seats_available).toBe(26);

    const detailRes = await request(app).get(`/api/events/${eventId}`);
    expect(detailRes.body.event.occupied_seats).toEqual(
      expect.arrayContaining(['A1', 'A2', 'A3', 'A4'])
    );
  });

  it('prevents double-booking an already reserved or preset occupied seat with 409', async () => {
    // Preset occupied seat A3
    const presetRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId, seats: ['A3'] });
    expect(presetRes.status).toBe(409);

    // User 1 books D1
    await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId, seats: ['D1'] });

    // User 2 attempts to book D1
    const conflictRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${otherUserToken}`)
      .send({ eventId, seats: ['D1', 'D2'] });
    expect(conflictRes.status).toBe(409);

    const detailRes = await request(app).get(`/api/events/${eventId}`);
    expect(detailRes.body.event.seats_available).toBe(27);
  });

  it('rejects booking on a sold-out event with 409 and invalid seat payloads with 400', async () => {
    const soldRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId: soldOutEventId, seats: ['A1'] });
    expect(soldRes.status).toBe(409);

    const emptyRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId, seats: [] });
    expect(emptyRes.status).toBe(400);

    const tooManyRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId, seats: ['A1', 'A2', 'A5', 'A6', 'A7', 'A8', 'B1'] });
    expect(tooManyRes.status).toBe(400);
  });

  it('lists only the authenticated user bookings and allows cancelling to restore seats', async () => {
    const createRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId, seats: ['D7', 'D8'] });
    const bookingId = createRes.body.booking.id;

    const userList = await request(app)
      .get('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`);
    expect(userList.status).toBe(200);
    expect(userList.body.bookings).toHaveLength(1);
    expect(userList.body.bookings[0].event.id).toBe(eventId);

    const otherList = await request(app)
      .get('/api/bookings')
      .set('Authorization', `Bearer ${otherUserToken}`);
    expect(otherList.body.bookings).toHaveLength(0);

    // Other user cannot cancel
    const forbiddenCancel = await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    expect(forbiddenCancel.status).toBe(403);

    // Owner cancels booking
    const cancelRes = await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking.status).toBe('cancelled');
    expect(cancelRes.body.event.seats_available).toBe(28);

    // Seats are now available for booking again
    const rebookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${otherUserToken}`)
      .send({ eventId, seats: ['D7'] });
    expect(rebookRes.status).toBe(201);

    // Cancelling an already cancelled booking returns 409
    const doubleCancel = await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(doubleCancel.status).toBe(409);
  });
});
