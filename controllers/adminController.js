const { sendSuccess } = require('../utils/response');
const catchAsync = require('../utils/catchAsync');
const adminService = require('../services/adminService');

function reqInfo(req) {
  return { ip: req.ip, ua: req.headers['user-agent'] };
}

const listUsers = catchAsync(async (req, res) => {
  const { items, meta } = await adminService.listUsers(req.query);
  return sendSuccess(res, { statusCode: 200, message: 'Users fetched', data: { items }, meta });
});

const getUser = catchAsync(async (req, res) => {
  const user = await adminService.getUser(req.params.id);
  return sendSuccess(res, { statusCode: 200, message: 'User fetched', data: { user } });
});

const updateRole = catchAsync(async (req, res) => {
  const user = await adminService.updateRole(req.params.id, req.body.role, req.user._id, reqInfo(req));
  return sendSuccess(res, { statusCode: 200, message: 'Role updated', data: { user } });
});

const updateStatus = catchAsync(async (req, res) => {
  const user = await adminService.updateStatus(req.params.id, req.body.isActive, req.user._id, reqInfo(req));
  return sendSuccess(res, { statusCode: 200, message: 'Status updated', data: { user } });
});

const deleteUser = catchAsync(async (req, res) => {
  await adminService.deleteUser(req.params.id, req.user._id, reqInfo(req));
  return sendSuccess(res, { statusCode: 200, message: 'User deleted', data: null });
});

const auditLogs = catchAsync(async (req, res) => {
  const { items, meta } = await adminService.listAuditLogs(req.query);
  return sendSuccess(res, { statusCode: 200, message: 'Audit logs fetched', data: { items }, meta });
});

const stats = catchAsync(async (_req, res) => {
  const data = await adminService.getStats();
  return sendSuccess(res, { statusCode: 200, message: 'Stats fetched', data });
});

module.exports = { listUsers, getUser, updateRole, updateStatus, deleteUser, auditLogs, stats };
