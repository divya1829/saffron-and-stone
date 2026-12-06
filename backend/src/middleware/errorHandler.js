import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route ${req.method} ${req.originalUrl} not found.`,
    code: 'NOT_FOUND'
  });
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';

  if (!err.statusCode) {
    if (err.code === '23505') {
      statusCode = 409;
      code = 'DUPLICATE_RECORD';
    } else if (err.code === '22P02') {
      statusCode = 400;
      code = 'INVALID_INPUT';
    }
  }

  if (statusCode >= 500) {
    console.error(`[API Error] ${code}: ${err.message}`);
  }

  const payload = {
    error:
      statusCode >= 500 && env.nodeEnv === 'production'
        ? 'An unexpected server error occurred. Please try again.'
        : err.message || 'An unexpected error occurred.',
    code
  };

  if (err.details) {
    payload.details = err.details;
  }

  res.status(statusCode).json(payload);
}
