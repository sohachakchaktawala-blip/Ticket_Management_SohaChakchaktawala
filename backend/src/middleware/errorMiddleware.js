const AppError = require('../models/AppError');

/**
 * Express centralized error handling middleware.
 */
function errorMiddleware(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }

  if (err && /UNIQUE constraint failed/i.test(String(err.message || ''))) {
    return res.status(409).json({ error: 'Duplicate value violates unique constraint.' });
  }

  return res.status(500).json({ error: 'Internal server error.' });
}

module.exports = errorMiddleware;
