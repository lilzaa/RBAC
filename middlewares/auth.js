const User = require('../models/User');
const { verifyAccessToken } = require('../utils/tokens');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

/**
 * Authenticate: require a valid Bearer access token. Attaches req.user.
 */
const authenticate = catchAsync(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const [, token] = header.split(' ');
  if (!token) throw new AppError('Authentication required', 401);

  const payload = verifyAccessToken(token);
  const user = await User.findById(payload.sub);
  if (!user) throw new AppError('User no longer exists', 401);
  if (!user.isActive) throw new AppError('Account is deactivated', 403);
  if (!user.isVerified) throw new AppError('Email not verified', 403);

  req.user = user;
  next();
});

/**
 * Optional auth: attaches req.user if a valid token is present, but does not
 * reject anonymous requests.
 */
const optionalAuth = catchAsync(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const [, token] = header.split(' ');
  if (token) {
    try {
      const payload = verifyAccessToken(token);
      const user = await User.findById(payload.sub);
      if (user && user.isActive && user.isVerified) req.user = user;
    } catch {
      // ignore — optional
    }
  }
  next();
});

/**
 * authorize(roles): restrict the route to the given roles. Must run after
 * authenticate.
 */
function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(new AppError('Authentication required', 401));
    if (!roles.includes(req.user.role)) {
      return next(new AppError('Forbidden: insufficient permissions', 403));
    }
    next();
  };
}

module.exports = { authenticate, optionalAuth, authorize };
