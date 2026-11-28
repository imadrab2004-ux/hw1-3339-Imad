const mongoose = require('mongoose');

class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/** Wraps an async route handler so rejected promises reach the error middleware. */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** Throws 400 when a route parameter is not a valid MongoDB ObjectId. */
function assertObjectId(value, label) {
  if (!mongoose.isValidObjectId(value)) {
    throw new HttpError(400, `Invalid ${label}`);
  }
}

/** Express error middleware: converts known errors into JSON responses with proper status codes. */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, ...(err.details && { details: err.details }) });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.fromEntries(Object.entries(err.errors).map(([field, e]) => [field, e.message]));
    return res.status(400).json({ error: Object.values(details).join('. '), details });
  }

  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: `Invalid value for ${err.path}` });
  }

  // MongoDB unique-index violation (backs up the friendly pre-checks against race conditions).
  if (err && err.code === 11000) {
    return res.status(409).json({ error: 'A record with the same unique value already exists' });
  }

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON' });
  }

  if (err && /^Mongo\w*(ServerSelection|Network|NotConnected)/.test(err.name || '')) {
    return res.status(503).json({ error: 'Database is unavailable. Please make sure MongoDB is running.' });
  }

  console.error('Unexpected error:', err);
  return res.status(500).json({ error: 'Internal server error' });
}

module.exports = { HttpError, asyncHandler, assertObjectId, errorHandler };
