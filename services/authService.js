const User = require('../models/User');
const Resource = require('../models/Resource');
const AppError = require('../utils/AppError');
const { signAccessToken, signRefreshToken, verifyRefreshToken, randomToken } = require('../utils/tokens');
const { sendEmail } = require('../config/email');
const env = require('../config/env');
const { logAudit } = require('../utils/audit');

async function register(input, reqInfo) {
  const existing = await User.findOne({ email: input.email });
  if (existing) throw new AppError('Email already registered', 409);

  const user = await User.create(input);
  const verificationToken = randomToken();
  user.verificationToken = verificationToken;
  await user.save();

  const verifyUrl = `${env.clientUrl}/verify-email/${verificationToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Verify your email',
    text: `Verify your email: ${verifyUrl}`,
    html: `<p>Click to verify your email:</p><a href="${verifyUrl}">${verifyUrl}</a>`,
  });

  logAudit({ userId: user._id, action: 'register', module: 'auth', ipAddress: reqInfo.ip, userAgent: reqInfo.ua });

  return { user };
}

async function login({ email, password }, reqInfo) {
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    logAudit({ action: 'failed_login', module: 'auth', ipAddress: reqInfo.ip, userAgent: reqInfo.ua });
    throw new AppError('Invalid credentials', 401);
  }
  if (!user.isActive) throw new AppError('Account is deactivated', 403);
  if (!user.isVerified) throw new AppError('Email not verified. Check your inbox.', 403);

  const ok = await user.comparePassword(password);
  if (!ok) {
    logAudit({ userId: user._id, action: 'failed_login', module: 'auth', ipAddress: reqInfo.ip, userAgent: reqInfo.ua });
    throw new AppError('Invalid credentials', 401);
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshToken = refreshToken;
  await user.save();

  logAudit({ userId: user._id, action: 'login', module: 'auth', ipAddress: reqInfo.ip, userAgent: reqInfo.ua });

  return { user, accessToken, refreshToken };
}

async function refresh(refreshToken, reqInfo) {
  if (!refreshToken) throw new AppError('Refresh token required', 400);
  const payload = verifyRefreshToken(refreshToken);

  const user = await User.findById(payload.sub).select('+refreshToken');
  if (!user) throw new AppError('User not found', 401);
  if (user.refreshToken !== refreshToken) {
    // Possible reuse — invalidate to be safe (rotation).
    user.refreshToken = null;
    await user.save();
    throw new AppError('Refresh token invalid or reused', 401);
  }

  const newAccessToken = signAccessToken(user);
  const newRefreshToken = signRefreshToken(user);
  user.refreshToken = newRefreshToken;
  await user.save();

  logAudit({ userId: user._id, action: 'refresh_token', module: 'auth', ipAddress: reqInfo.ip, userAgent: reqInfo.ua });

  return { accessToken, refreshToken: newRefreshToken };
}

async function logout(refreshToken, reqInfo) {
  if (!refreshToken) throw new AppError('Refresh token required', 400);
  const payload = verifyRefreshToken(refreshToken);
  const user = await User.findById(payload.sub).select('+refreshToken');
  if (user) {
    user.refreshToken = null;
    await user.save();
    logAudit({ userId: user._id, action: 'logout', module: 'auth', ipAddress: reqInfo.ip, userAgent: reqInfo.ua });
  }
  return { revoked: true };
}

async function forgotPassword(email, reqInfo) {
  const user = await User.findOne({ email });
  // Always return success to avoid email enumeration.
  if (!user) return { sent: true };

  const token = randomToken();
  user.resetPasswordToken = token;
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save();

  const resetUrl = `${env.clientUrl}/reset-password/${token}`;
  await sendEmail({
    to: user.email,
    subject: 'Password reset',
    text: `Reset your password (valid 15 min): ${resetUrl}`,
    html: `<p>Reset your password (valid 15 min):</p><a href="${resetUrl}">${resetUrl}</a>`,
  });

  logAudit({ userId: user._id, action: 'forgot_password', module: 'auth', ipAddress: reqInfo.ip, userAgent: reqInfo.ua });
  return { sent: true };
}

async function resetPassword({ token, password }, reqInfo) {
  const user = await User.findOne({
    resetPasswordToken: token,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires');
  if (!user) throw new AppError('Reset token invalid or expired', 400);

  user.password = password;
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;
  user.refreshToken = null; // invalidate old sessions
  await user.save();

  logAudit({ userId: user._id, action: 'reset_password', module: 'auth', ipAddress: reqInfo.ip, userAgent: reqInfo.ua });
  return { reset: true };
}

async function verifyEmail(token) {
  if (!token) throw new AppError('Verification token required', 400);
  const user = await User.findOne({ verificationToken: token }).select('+verificationToken');
  if (!user) throw new AppError('Invalid verification token', 400);
  user.isVerified = true;
  user.verificationToken = null;
  await user.save();
  logAudit({ userId: user._id, action: 'verify_email', module: 'auth' });
  return { verified: true };
}

module.exports = { register, login, refresh, logout, forgotPassword, resetPassword, verifyEmail };
