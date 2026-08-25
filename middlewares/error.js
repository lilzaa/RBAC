const mongoose = require('mongoose');
const { JsonWebTokenError } = require('jsonwebtoken');
const AppError = require('../utils/AppError');
const { sendError } = require('../utils/response');
const env = require('../config/env');
const logger = require('../config/logger');

/**
 * Convert known non-AppError errors into operational AppErrors so the global
 * handler can render them consistently.
 */
function convertError(err) {
  if (err instanceof AppError) return err;

  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return new AppError('Validation failed', 422, errors);
  }

  if (err instanceof mongoose.Error.CastError) {
    return new AppError(`Invalid ${err.path}: ${err.value}`, 400);
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {}).join(', ');
    return new AppError(`Duplicate value for: ${field}`, 409);
  }

  if (err instanceof JsonWebTokenError) {
    return new AppError('Invalid token', 401);
  }

  if (err.name === 'TokenExpiredError') {
    return new AppError('Token expired', 401);
  }

  // Unknown / programmer error
  return new AppError(err.message || 'Internal Server Error', 500);
}

// 404 for undefined routes.
function notFound(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

// Global error handler (must have 4 args).
// eslint-disable-next-line no-unused-vars
function globalErrorHandler(err, req, res, _next) {
  const error = convertError(err);

  if (error.statusCode >= 500) {
    logger.error(error);
  } else {
    logger.warn(error.message);
  }

  const body = { success: false, statusCode: error.statusCode, message: error.message };
  if (error.details) body.errors = error.details;

  if (env.isDev) {
    body.stack = error.stack;
  }

  return sendError(res, body);
}

module.exports = { notFound, globalErrorHandler };
