const request = require('supertest');
const app = require('../src/app');

describe('GET /api/health', () => {
  it('returns 200 OK with service health metadata', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: 'ok',
      service: 'event-ticket-booking-api',
    });
  });
});
