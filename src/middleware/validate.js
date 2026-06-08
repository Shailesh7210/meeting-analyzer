const { validationResult } = require('express-validator');
const { errorResponse } = require('../utils/response');

/**
 * Runs after express-validator chains and returns a unified error if validation fails.
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors
      .array()
      .map((e) => e.msg)
      .join('; ');
    return errorResponse(res, 'VALIDATION_ERROR', messages, 422);
  }
  next();
};

module.exports = validate;
