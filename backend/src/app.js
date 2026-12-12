const express = require('express');

const app = express();

app.use(express.json());

/**
 * Health check endpoint to verify the API service is running.
 */
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'event-ticket-booking-api',
  });
});

module.exports = app;
