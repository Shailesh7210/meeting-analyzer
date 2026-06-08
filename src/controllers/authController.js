const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { successResponse, errorResponse } = require('../utils/response');
const logger = require('../utils/logger');

const signToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const register = async (req, res, next) => {
  const traceId = res.locals.traceId;
  try {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return errorResponse(res, 'DUPLICATE_ERROR', 'Email already registered', 409);
    }

    const user = await User.create({ name, email, password });
    const token = signToken(user._id);

    logger.info('User registered', { traceId, userId: user._id });

    return successResponse(res, { user, token }, 201);
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  const traceId = res.locals.traceId;
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return errorResponse(res, 'INVALID_CREDENTIALS', 'Invalid email or password', 401);
    }

    const token = signToken(user._id);

    // Remove password from output
    user.password = undefined;

    logger.info('User logged in', { traceId, userId: user._id });

    return successResponse(res, { user, token });
  } catch (err) {
    next(err);
  }
};

const getMe = async (req, res) => {
  return successResponse(res, { user: req.user });
};

module.exports = { register, login, getMe };
