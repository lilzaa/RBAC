const { sendSuccess } = require('../utils/response');
const catchAsync = require('../utils/catchAsync');
const resourceService = require('../services/resourceService');
const { buildQuery } = require('../utils/pagination');

function reqInfo(req) {
  return { ip: req.ip, ua: req.headers['user-agent'] };
}

const list = catchAsync(async (req, res) => {
  const query = buildQuery(req);
  const { items, meta } = await resourceService.listResources(query);
  return sendSuccess(res, { statusCode: 200, message: 'Resources fetched', data: { items }, meta });
});

const getOne = catchAsync(async (req, res) => {
  const resource = await resourceService.getResource(req.params.id);
  return sendSuccess(res, { statusCode: 200, message: 'Resource fetched', data: { resource } });
});

const create = catchAsync(async (req, res) => {
  const resource = await resourceService.createResource(req.user._id, req.body, reqInfo(req));
  return sendSuccess(res, { statusCode: 201, message: 'Resource created', data: { resource } });
});

const update = catchAsync(async (req, res) => {
  const resource = await resourceService.updateResource(
    req.params.id,
    req.user._id.toString(),
    req.user.role,
    req.body,
    reqInfo(req),
  );
  return sendSuccess(res, { statusCode: 200, message: 'Resource updated', data: { resource } });
});

const remove = catchAsync(async (req, res) => {
  await resourceService.deleteResource(req.params.id, req.user._id.toString(), req.user.role, reqInfo(req));
  return sendSuccess(res, { statusCode: 200, message: 'Resource deleted', data: null });
});

const bulkStatus = catchAsync(async (req, res) => {
  const result = await resourceService.bulkStatus(req.body.ids, req.body.status, req.user._id, reqInfo(req));
  return sendSuccess(res, { statusCode: 200, message: 'Bulk status updated', data: result });
});

const bulkDelete = catchAsync(async (req, res) => {
  const result = await resourceService.bulkDelete(req.body.ids, req.user._id, reqInfo(req));
  return sendSuccess(res, { statusCode: 200, message: 'Bulk delete done', data: result });
});

const exportAll = catchAsync(async (req, res) => {
  const items = await resourceService.exportAll();
  return sendSuccess(res, { statusCode:200, message: 'Export fetched', data: { items } });
});

module.exports = { list, getOne, create, update, remove, bulkStatus, bulkDelete, exportAll };
