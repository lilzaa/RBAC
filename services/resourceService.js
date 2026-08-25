const Resource = require('../models/Resource');
const AppError = require('../utils/AppError');
const { logAudit } = require('../utils/audit');
const { paginationMeta } = require('../utils/response');

async function listResources(query) {
  const { filter, sort, skip, limit, page } = query;
  const [total, items] = await Promise.all([
    Resource.countDocuments(filter),
    Resource.find(filter).sort(sort).skip(skip).limit(limit).populate('owner', 'name email'),
  ]);
  return { items, meta: paginationMeta({ total, page, limit }) };
}

async function getResource(id) {
  const resource = await Resource.findOne({ _id: id, deletedAt: null }).populate(
    'owner',
    'name email',
  );
  if (!resource) throw new AppError('Resource not found', 404);
  return resource;
}

async function createResource(userId, input, reqInfo) {
  const resource = await Resource.create({ ...input, owner: userId });
  logAudit({
    userId,
    action: 'create',
    module: 'resource',
    resourceId: resource._id,
    after: resource.toObject(),
    ipAddress: reqInfo.ip,
    userAgent: reqInfo.ua,
  });
  return resource;
}

async function updateResource(id, userId, role, input, reqInfo) {
  const resource = await Resource.findOne({ _id: id, deletedAt: null });
  if (!resource) throw new AppError('Resource not found', 404);
  if (role !== 'admin' && resource.owner.toString() !== userId) {
    throw new AppError('Forbidden: not the owner', 403);
  }
  const before = resource.toObject();
  Object.assign(resource, input);
  await resource.save();
  logAudit({
    userId,
    action: 'update',
    module: 'resource',
    resourceId: resource._id,
    before,
    after: resource.toObject(),
    ipAddress: reqInfo.ip,
    userAgent: reqInfo.ua,
  });
  return resource;
}

async function deleteResource(id, userId, role, reqInfo) {
  const resource = await Resource.findOne({ _id: id, deletedAt: null });
  if (!resource) throw new AppError('Resource not found', 404);
  if (role !== 'admin' && resource.owner.toString() !== userId) {
    throw new AppError('Forbidden: not the owner', 403);
  }
  const before = resource.toObject();
  // Soft delete by default; admins can hard-delete via admin routes.
  resource.deletedAt = new Date();
  await resource.save();
  logAudit({
    userId,
    action: 'delete',
    module: 'resource',
    resourceId: resource._id,
    before,
    ipAddress: reqInfo.ip,
    userAgent: reqInfo.ua,
  });
  return { deleted: true };
}

async function bulkStatus(ids, status, userId, reqInfo) {
  const result = await Resource.updateMany(
    { _id: { $in: ids }, deletedAt: null },
    { status },
  );
  logAudit({ userId, action: 'bulk_status', module: 'resource', after: { ids, status }, ipAddress: reqInfo.ip, userAgent: reqInfo.ua });
  return { modifiedCount: result.modifiedCount };
}

async function bulkDelete(ids, userId, reqInfo) {
  const result = await Resource.updateMany(
    { _id: { $in: ids }, deletedAt: null },
    { deletedAt: new Date() },
  );
  logAudit({ userId, action: 'bulk_delete', module: 'resource', after: { ids }, ipAddress: reqInfo.ip, userAgent: reqInfo.ua });
  return { modifiedCount: result.modifiedCount };
}

async function exportAll() {
  return Resource.find({ deletedAt: null }).populate('owner', 'name email').lean();
}

module.exports = {
  listResources,
  getResource,
  createResource,
  updateResource,
  deleteResource,
  bulkStatus,
  bulkDelete,
  exportAll,
};
