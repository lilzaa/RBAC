/**
 * Wraps an async route handler so rejected promises are forwarded to the
 * global error middleware instead of crashing the process.
 */
function catchAsync(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = catchAsync;
