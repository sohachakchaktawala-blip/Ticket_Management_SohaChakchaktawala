const request = require('supertest');
const { createApp } = require('../src/app');

describe('Auth API (/api/auth)', () => {
  let app;

  beforeEach(() => {
    app = createApp({ dbPath: ':memory:', seed: false });
  });

  afterEach(() => {
    if (app && app.locals && app.locals.db) {
      app.locals.db.close();
    }
  });

  it('registers a new user and returns a JWT token without password hash', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'alice@example.com', password: 'Password123!', role: 'user' });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toMatchObject({
      email: 'alice@example.com',
      role: 'user',
    });
    expect(res.body.user.id).toBeDefined();
    expect(res.body.user.password_hash).toBeUndefined();
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ email: 'dup@example.com', password: 'Password123!' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'dup@example.com', password: 'Password123!' });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already/i);
  });

  it('rejects invalid email or short password with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'not-an-email', password: '123' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it('logs in an existing user with valid credentials and rejects wrong password', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ email: 'bob@example.com', password: 'SecretPassword!', role: 'admin' });

    const badRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'bob@example.com', password: 'WrongPassword' });
    expect(badRes.status).toBe(401);

    const goodRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'bob@example.com', password: 'SecretPassword!' });
    expect(goodRes.status).toBe(200);
    expect(goodRes.body.token).toBeTruthy();
    expect(goodRes.body.user).toMatchObject({
      email: 'bob@example.com',
      role: 'admin',
    });
  });

  it('returns current authenticated user on GET /api/auth/me and rejects missing/invalid token', async () => {
    const unauthRes = await request(app).get('/api/auth/me');
    expect(unauthRes.status).toBe(401);

    const regRes = await request(app)
      .post('/api/auth/register')
      .send({ email: 'me@example.com', password: 'Password123!' });

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${regRes.body.token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.user).toMatchObject({
      email: 'me@example.com',
      role: 'user',
    });
  });
});
