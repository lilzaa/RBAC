const { sendSuccess } = require('../utils/response');
const catchAsync = require('../utils/catchAsync');
const authService = require('../services/authService');

function reqInfo(req) {
  return { ip: req.ip, ua: req.headers['user-agent'] };
}

const register = catchAsync(async (req, res) => {
  const { user } = await authService.register(req.body, reqInfo(req));
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Registered. Check your email to verify your account.',
    data: { user },
  });
});

const login = catchAsync(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.login(req.body, reqInfo(req));
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Login successful',
    data: { user, accessToken, refreshToken },
  });
});

const refresh = catchAsync(async (req, res) => {
  const { accessToken, refreshToken } = await authService.refresh(req.body.refreshToken, reqInfo(req));
  return sendSuccess(res, { statusCode: 200, message: 'Token refreshed', data: { accessToken, refreshToken } });
});

const logout = catchAsync(async (req, res) => {
  await authService.logout(req.body.refreshToken, reqInfo(req));
  return sendSuccess(res, { statusCode: 200, message: 'Logged out', data: null });
});

const forgotPassword = catchAsync(async (req, res) => {
  await authService.forgotPassword(req.body.email, reqInfo(req));
  return sendSuccess(res, { statusCode: 200, message: 'If that email exists, a reset link was sent.', data: null });
});

const resetPassword = catchAsync(async (req, res) => {
  await authService.resetPassword(req.body, reqInfo(req));
  return sendSuccess(res, { statusCode: 200, message: 'Password reset successful', data: null });
});

const verifyEmail = catchAsync(async (req, res) => {
  await authService.verifyEmail(req.params.token);
  return sendSuccess(res, { statusCode: 200, message: 'Email verified', data: null });
});

module.exports = { register, login, refresh, logout, forgotPassword, resetPassword, verifyEmail };
