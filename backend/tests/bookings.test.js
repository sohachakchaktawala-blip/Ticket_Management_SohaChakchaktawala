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
      totalPrice: 900,
      currency: 'INR',
      paymentMethod: 'pay_at_venue',
      paymentStatus: 'pay_at_venue',
      paymentReference: null,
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

  it('supports online INR payment gateway via UPI and Card and validates payment details', async () => {
    const invalidMethod = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId, seats: ['A1'], paymentMethod: 'bitcoin' });
    expect(invalidMethod.status).toBe(400);

    const invalidUpi = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId, seats: ['A1'], paymentMethod: 'upi', paymentDetails: { upiId: 'invalid' } });
    expect(invalidUpi.status).toBe(400);

    const upiRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        eventId,
        seats: ['A1'],
        paymentMethod: 'upi',
        paymentDetails: { upiId: 'cinema@okaxis' },
      });
    expect(upiRes.status).toBe(201);
    expect(upiRes.body.booking).toMatchObject({
      totalPrice: 450,
      currency: 'INR',
      paymentMethod: 'upi',
      paymentStatus: 'paid',
    });
    expect(upiRes.body.booking.paymentReference).toMatch(/^PAY-INR-/);

    const cardRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${otherUserToken}`)
      .send({
        eventId,
        seats: ['A2'],
        paymentMethod: 'card',
        paymentDetails: { cardNumber: '4242 4242 4242 4242', expiry: '12/28', cvv: '123' },
      });
    expect(cardRes.status).toBe(201);
    expect(cardRes.body.booking).toMatchObject({
      totalPrice: 450,
      currency: 'INR',
      paymentMethod: 'card',
      paymentStatus: 'paid',
    });
    expect(cardRes.body.booking.paymentReference).toMatch(/^PAY-INR-/);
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

  it('supports POST /api/events/:id/book with ticket count, GET /api/bookings/me, and POST /api/bookings/:id/cancel', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.booking.tickets).toBe(2);
    expect(bookRes.body.booking.totalPrice).toBe(900);
    expect(bookRes.body.event.seats_available).toBe(26);

    const meRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.bookings).toHaveLength(1);

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking.status).toBe('cancelled');
    expect(cancelRes.body.event.seats_available).toBe(28);
  });

  it('rejects booking or cancelling for an event whose date_time is in the past', async () => {
    const adminRes = await request(app)
      .post('/api/auth/register')
      .send({ email: 'pastadmin@example.com', password: 'Password123!', role: 'admin' });
    const adminToken = adminRes.body.token;

    const pastEventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        event_code: 'PAST-EVT-01',
        name: 'Past Screening',
        venue: 'Old Hall',
        category: 'cinema',
        display_date: 'Jan 01, 2020 • 8:00 PM',
        date_time: '2020-01-01T20:00:00.000Z',
        ticket_price: 200,
        total_seats: 20,
      });
    const pastEventId = pastEventRes.body.event.id;

    const pastBookRes = await request(app)
      .post(`/api/events/${pastEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(pastBookRes.status).toBe(400);

    // Book a future event, then move its date_time into the past to verify cancel guard
    const futureRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    const bookingId = futureRes.body.booking.id;

    await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ date_time: '2020-01-01T20:00:00.000Z' });

    const pastCancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(pastCancelRes.status).toBe(400);
  });
});
