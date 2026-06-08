const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { errorResponse } = require('../utils/response');
const logger = require('../utils/logger');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return errorResponse(res, 'UNAUTHORIZED', 'No token provided. Please log in.', 401);
    }

    const token = authHeader.split(' ')[1];

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return errorResponse(res, 'TOKEN_EXPIRED', 'Your session has expired. Please log in again.', 401);
      }
      return errorResponse(res, 'INVALID_TOKEN', 'Invalid token. Please log in again.', 401);
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return errorResponse(res, 'USER_NOT_FOUND', 'User no longer exists.', 401);
    }

    req.user = user;
    logger.debug('User authenticated', { traceId: res.locals.traceId, userId: user._id });
    next();
  } catch (error) {
    logger.error('Authentication error', { traceId: res.locals.traceId, error: error.message });
    next(error);
  }
};

module.exports = authenticate;
