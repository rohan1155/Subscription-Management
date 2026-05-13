const crypto = require('crypto');

/**
 * Request ID middleware (Section 5.13).
 * Generates a unique UUID for each incoming request,
 * attaches it to req.id, and passes it in X-Request-Id header.
 */
const requestIdMiddleware = (req, res, next) => {
  const id = req.headers['x-request-id'] || crypto.randomUUID();
  req.id = id;
  res.setHeader('X-Request-Id', id);
  next();
};

module.exports = requestIdMiddleware;
