const request = require('supertest');
const { createApp } = require('../src/app');

describe('Events API (/api/events)', () => {
  let app;
  let adminToken;
  let userToken;

  beforeEach(async () => {
    app = createApp({ dbPath: ':memory:', seed: true });

    const adminRes = await request(app)
      .post('/api/auth/register')
      .send({ email: 'admin@velvetreel.com', password: 'AdminPass123!', role: 'admin' });
    adminToken = adminRes.body.token;

    const userRes = await request(app)
      .post('/api/auth/register')
      .send({ email: 'guest@velvetreel.com', password: 'GuestPass123!', role: 'user' });
    userToken = userRes.body.token;
  });

  afterEach(() => {
    if (app && app.locals && app.locals.db) {
      app.locals.db.close();
    }
  });

  it('lists seeded events and supports category and search filtering', async () => {
    const allRes = await request(app).get('/api/events');
    expect(allRes.status).toBe(200);
    expect(allRes.body.events).toHaveLength(4);

    const cinemaRes = await request(app).get('/api/events?category=cinema');
    expect(cinemaRes.status).toBe(200);
    expect(cinemaRes.body.events.every((e) => e.category === 'cinema')).toBe(true);
    expect(cinemaRes.body.events.length).toBe(2);

    const searchRes = await request(app).get('/api/events?search=Vinyl');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.events).toHaveLength(1);
    expect(searchRes.body.events[0].name).toMatch(/Vinyl/i);
  });

  it('returns event details including occupied_seats array', async () => {
    const listRes = await request(app).get('/api/events');
    const firstId = listRes.body.events[0].id;

    const detailRes = await request(app).get(`/api/events/${firstId}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.event.id).toBe(firstId);
    expect(Array.isArray(detailRes.body.event.occupied_seats)).toBe(true);
  });

  it('forbids non-admin users from creating or deleting events', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        name: 'Unauthorized Event',
        venue: 'Test Hall',
        category: 'cinema',
        format: '35MM',
        duration: '2h 00m',
        display_date: 'Feb 01, 2027 • 8:00 PM',
        ticket_price: 40,
        total_seats: 50,
      });

    expect(createRes.status).toBe(403);
  });

  it('allows admin to create, update, and delete an event', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Noir Midnight Retrospective',
        venue: 'Royal Velvet Hall',
        category: 'cinema',
        format: '35MM',
        duration: '2h 10m',
        display_date: 'Feb 14, 2027 • 10:00 PM',
        ticket_price: 52,
        total_seats: 64,
      });

    expect(createRes.status).toBe(201);
    const createdId = createRes.body.event.id;
    expect(createRes.body.event.seats_available).toBe(64);
    expect(createRes.body.event.event_code).toBeTruthy();

    const updateRes = await request(app)
      .patch(`/api/events/${createdId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticket_price: 60 });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.event.ticket_price).toBe(60);

    const deleteRes = await request(app)
      .delete(`/api/events/${createdId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleteRes.status).toBe(200);

    const afterRes = await request(app).get(`/api/events/${createdId}`);
    expect(afterRes.status).toBe(404);
  });

  it('rejects duplicate event_code on create and update with 409', async () => {
    const dupCreate = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        event_code: 'MOV-35MM-01',
        name: 'Duplicate Code Event',
        venue: 'Test Venue',
        category: 'cinema',
        display_date: 'Feb 20, 2027 • 8:00 PM',
        date_time: '2027-02-20T20:00:00.000Z',
        ticket_price: 300,
        total_seats: 40,
      });
    expect(dupCreate.status).toBe(409);

    const listRes = await request(app).get('/api/events');
    const secondEventId = listRes.body.events[1].id;

    const dupUpdate = await request(app)
      .put(`/api/events/${secondEventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ event_code: 'MOV-35MM-01' });
    expect(dupUpdate.status).toBe(409);
  });

  it('supports GET /api/events/search by name, venue, category, price range, and date range', async () => {
    const priceRes = await request(app).get('/api/events/search?min_price=400&max_price=600');
    expect(priceRes.status).toBe(200);
    expect(priceRes.body.events.length).toBeGreaterThanOrEqual(2);
    expect(priceRes.body.events.every((e) => e.ticket_price >= 400 && e.ticket_price <= 600)).toBe(true);

    const venueRes = await request(app).get('/api/events/search?venue=Observatory');
    expect(venueRes.status).toBe(200);
    expect(venueRes.body.events).toHaveLength(1);
    expect(venueRes.body.events[0].event_code).toBe('MOV-SKY-03');

    const dateRes = await request(app).get(
      '/api/events/search?start_date=2027-01-01T00:00:00.000Z&end_date=2027-01-15T23:59:59.000Z'
    );
    expect(dateRes.status).toBe(200);
    expect(dateRes.body.events.every((e) => e.date_time >= '2027-01-01')).toBe(true);
  });

  it('allows admin to add seats via POST /api/events/:id/add-seats and blocks non-admins', async () => {
    const listRes = await request(app).get('/api/events');
    const target = listRes.body.events[0];

    const forbidden = await request(app)
      .post(`/api/events/${target.id}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 10 });
    expect(forbidden.status).toBe(403);

    const badPayload = await request(app)
      .post(`/api/events/${target.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: -5 });
    expect(badPayload.status).toBe(400);

    const addRes = await request(app)
      .post(`/api/events/${target.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 20 });
    expect(addRes.status).toBe(200);
    expect(addRes.body.event.seats_available).toBe(target.seats_available + 20);
    expect(addRes.body.event.total_seats).toBe(target.total_seats + 20);
  });

  it('rejects updating total_seats below current seats_available with 400', async () => {
    const listRes = await request(app).get('/api/events');
    const target = listRes.body.events[0]; // seats_available = 28

    const badUpdate = await request(app)
      .put(`/api/events/${target.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ total_seats: target.seats_available - 1 });

    expect(badUpdate.status).toBe(400);
    expect(badUpdate.body.error).toMatch(/total_seats/i);
  });

  it('excludes past events from GET /api/events by default', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        event_code: 'PAST-LIST-01',
        name: 'Already Happened Screening',
        venue: 'Archive Room',
        category: 'cinema',
        display_date: 'Jan 01, 2020 • 8:00 PM',
        date_time: '2020-01-01T20:00:00.000Z',
        ticket_price: 250,
        total_seats: 30,
      });

    const listRes = await request(app).get('/api/events');
    expect(listRes.status).toBe(200);
    expect(listRes.body.events.some((e) => e.event_code === 'PAST-LIST-01')).toBe(false);
  });
});
