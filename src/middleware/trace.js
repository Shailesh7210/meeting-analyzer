const { v4: uuidv4 } = require('uuid');

/**
 * Middleware to attach a trace ID to every request.
 * Uses x-trace-id header if provided, otherwise generates a new UUID.
 */
const traceMiddleware = (req, res, next) => {
  const traceId = req.headers['x-trace-id'] || uuidv4();
  res.locals.traceId = traceId;
  res.setHeader('x-trace-id', traceId);
  next();
};

module.exports = traceMiddleware;
