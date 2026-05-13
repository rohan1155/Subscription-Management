/**
 * Structured JSON Logger (Section 5.13).
 *
 * Logs are written in structured JSON tagged by request identifier,
 * allowing the full trace of a single user action to be reconstructed.
 * Sensitive data such as passwords and payment tokens is filtered
 * from logs at the serialisation layer.
 */

const SENSITIVE_KEYS = ['password', 'passwordHash', 'token', 'authorization', 'jwt', 'secret', 'creditCard', 'cardNumber'];

/**
 * Recursively sanitize sensitive fields from an object.
 */
function sanitize(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(sanitize);

  const cleaned = {};
  for (const [key, value] of Object.entries(obj)) {
    if (SENSITIVE_KEYS.some(k => key.toLowerCase().includes(k))) {
      cleaned[key] = '[REDACTED]';
    } else if (typeof value === 'object' && value !== null) {
      cleaned[key] = sanitize(value);
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

function formatLog(level, message, data = {}, requestId = null) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    ...(requestId && { requestId }),
    message,
    ...(Object.keys(data).length > 0 && { data: sanitize(data) }),
  };
  return JSON.stringify(entry);
}

const logger = {
  info(message, data = {}, req = null) {
    console.log(formatLog('INFO', message, data, req?.id));
  },
  warn(message, data = {}, req = null) {
    console.warn(formatLog('WARN', message, data, req?.id));
  },
  error(message, data = {}, req = null) {
    console.error(formatLog('ERROR', message, data, req?.id));
  },
};

module.exports = logger;
