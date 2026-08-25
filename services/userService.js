const User = require('../models/User');
const Resource = require('../models/Resource');
const AppError = require('../utils/AppError');
const { logAudit } = require('../utils/audit');

async function getMe(userId) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);
  return user;
}

async function updateProfile(userId, updates, reqInfo) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);

  if (updates.email && updates.email !== user.email) {
    const exists = await User.findOne({ email: updates.email });
    if (exists) throw new AppError('Email already in use', 409);
    user.email = updates.email;
    user.isVerified = false;
  }
  if (updates.name) user.name = updates.name;
  await user.save();
  logAudit({ userId, action: 'update_profile', module: 'profile', after: updates, ipAddress: reqInfo.ip, userAgent: reqInfo.ua });
  return user;
}

async function changePassword(userId, { currentPassword, newPassword }, reqInfo) {
  const user = await User.findById(userId).select('+password');
  if (!user) throw new AppError('User not found', 404);
  const ok = await user.comparePassword(currentPassword);
  if (!ok) throw new AppError('Current password is incorrect', 401);
  user.password = newPassword;
  user.refreshToken = null; // force re-login
  await user.save();
  logAudit({ userId, action: 'change_password', module: 'profile', ipAddress: reqInfo.ip, userAgent: reqInfo.ua });
  return { changed: true };
}

async function deleteMe(userId, reqInfo) {
  // Soft delete the user's resources, then remove the user.
  await Resource.updateMany({ owner: userId, deletedAt: null }, { deletedAt: new Date() });
  await User.findByIdAndDelete(userId);
  logAudit({ userId, action: 'delete_account', module: 'profile', ipAddress: reqInfo.ip, userAgent: reqInfo.ua });
  return { deleted: true };
}

module.exports = { getMe, updateProfile, changePassword, deleteMe };
