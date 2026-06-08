const winston = require('winston');

const { combine, timestamp, printf, colorize, errors } = winston.format;

const logFormat = printf(({ level, message, timestamp, traceId, method, path, status, error, ...meta }) => {
  let log = `[${timestamp}] ${level.toUpperCase()}`;
  if (traceId) log += ` [trace:${traceId}]`;
  if (method && path) log += ` ${method} ${path}`;
  if (status) log += ` → ${status}`;
  log += ` | ${message}`;
  if (error) log += ` | error: ${error}`;
  if (Object.keys(meta).length) log += ` | ${JSON.stringify(meta)}`;
  return log;
});

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: combine(
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    errors({ stack: true }),
    logFormat
  ),
  transports: [
    new winston.transports.Console({
      format: combine(
        colorize({ all: false }),
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        logFormat
      ),
    }),
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
    }),
    new winston.transports.File({
      filename: 'logs/combined.log',
    }),
  ],
});

module.exports = logger;
