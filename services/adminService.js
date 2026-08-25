const User = require('../models/User');
const Resource = require('../models/Resource');
const AuditLog = require('../models/AuditLog');
const AppError = require('../utils/AppError');
const { logAudit } = require('../utils/audit');
const { paginationMeta } = require('../utils/response');

async function listUsers(query) {
  const { page, limit, sort, order, search, role, isActive } = query;
  const p = Math.max(1, parseInt(page, 10) || 1);
  const l = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (p - 1) * l;

  const filter = {};
  if (role) filter.role = role;
  if (typeof isActive !== 'undefined') filter.isActive = isActive;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const sortOrder = String(order).toLowerCase() === 'asc' ? 1 : -1;
  const [total, items] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter).sort({ [sort]: sortOrder }).skip(skip).limit(l),
  ]);
  return { items, meta: paginationMeta({ total, page: p, limit: l }) };
}

async function getUser(id) {
  const user = await User.findById(id);
  if (!user) throw new AppError('User not found', 404);
  return user;
}

async function updateRole(id, role, adminId, reqInfo) {
  const user = await User.findById(id);
  if (!user) throw new AppError('User not found', 404);
  const before = { role: user.role };
  user.role = role;
  await user.save();
  logAudit({ userId: adminId, action: 'change_role', module: 'admin', resourceId: user._id, before, after: { role }, ipAddress: reqInfo.ip, userAgent: reqInfo.ua });
  return user;
}

async function updateStatus(id, isActive, adminId, reqInfo) {
  const user = await User.findById(id);
  if (!user) throw new AppError('User not found', 404);
  const before = { isActive: user.isActive };
  user.isActive = isActive;
  await user.save();
  logAudit({ userId: adminId, action: 'change_status', module: 'admin', resourceId: user._id, before, after: { isActive }, ipAddress: reqInfo.ip, userAgent: reqInfo.ua });
  return user;
}

async function deleteUser(id, adminId, reqInfo) {
  const user = await User.findById(id);
  if (!user) throw new AppError('User not found', 404);
  await Resource.updateMany({ owner: id, deletedAt: null }, { deletedAt: new Date() });
  await User.findByIdAndDelete(id);
  logAudit({ userId: adminId, action: 'delete_user', module: 'admin', resourceId: id, before: user.toObject(), ipAddress: reqInfo.ip, userAgent: reqInfo.ua });
  return { deleted: true };
}

async function listAuditLogs(query) {
  const { page, limit, userId, action, module, createdFrom, createdTo } = query;
  const p = Math.max(1, parseInt(page, 10) || 1);
  const l = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (p - 1) * l;

  const filter = {};
  if (userId) filter.userId = userId;
  if (action) filter.action = action;
  if (module) filter.module = module;
  if (createdFrom || createdTo) {
    filter.createdAt = {};
    if (createdFrom) filter.createdAt.$gte = new Date(createdFrom);
    if (createdTo) filter.createdAt.$lte = new Date(createdTo);
  }

  const [total, items] = await Promise.all([
    AuditLog.countDocuments(filter),
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(l).populate('userId', 'name email'),
  ]);
  return { items, meta: paginationMeta({ total, page: p, limit: l }) };
}

async function getStats() {
  const [totalUsers, activeUsers, adminUsers, resources] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: true }),
    User.countDocuments({ role: 'admin' }),
    Resource.countDocuments({ deletedAt: null }),
  ]);
  return { totalUsers, activeUsers, adminUsers, resources };
}

module.exports = {
  listUsers,
  getUser,
  updateRole,
  updateStatus,
  deleteUser,
  listAuditLogs,
  getStats,
};
