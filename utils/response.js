/**
 * Standardized response helpers. Every controller uses these so the API
 * envelope is consistent: { success, statusCode, message, data, meta? }.
 */

function sendSuccess(res, { statusCode = 200, message = 'OK', data = null, meta = null }) {
  const body = { success: true, statusCode, message, data };
  if (meta) body.meta = meta;
  return res.status(statusCode).json(body);
}

function sendError(res, { statusCode = 500, message = 'Internal Server Error', errors = null }) {
  const body = { success: false, statusCode, message };
  if (errors) body.errors = errors;
  return res.status(statusCode).json(body);
}

function paginationMeta({ total, page, limit }) {
  const totalPages = Math.ceil(total / limit) || 0;
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

module.exports = { sendSuccess, sendError, paginationMeta };
