const rateLimit = require('express-rate-limit');

/**
 * Rate limiter for authentication endpoints.
 * Limits each IP to 20 requests per 15-minute window
 * to defend against brute-force attacks (Section 4.7).
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { msg: 'Too many requests from this IP, please try again after 15 minutes' },
});

module.exports = { authLimiter };
