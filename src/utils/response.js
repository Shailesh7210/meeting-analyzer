/**
 * Unified API response format
 */

const successResponse = (res, data, statusCode = 200) => {
  const traceId = res.locals.traceId;
  return res.status(statusCode).json({
    traceId,
    success: true,
    data,
  });
};

const errorResponse = (res, code, message, statusCode = 400) => {
  const traceId = res.locals.traceId;
  return res.status(statusCode).json({
    traceId,
    success: false,
    error: {
      code,
      message,
    },
  });
};

const paginatedResponse = (res, data, pagination) => {
  const traceId = res.locals.traceId;
  return res.status(200).json({
    traceId,
    success: true,
    data,
    pagination,
  });
};

module.exports = { successResponse, errorResponse, paginatedResponse };
