const AppError = require('./AppError');

/**
 * Parse and validate page-based pagination, sorting, and simple filters from
 * query params. Returns a mongo-ready filter/sort/projection set.
 */
function buildQuery(req) {
  const { page, limit, sort, order, search, status, category, tags, createdFrom, createdTo } =
    req.query;

  const p = Math.max(1, parseInt(page, 10) || 1);
  const l = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (p - 1) * l;

  const filter = { deletedAt: null };

  if (status) filter.status = status;
  if (category) filter.category = category;
  if (tags) filter.tags = { $in: String(tags).split(',').map((t) => t.trim()).filter(Boolean) };

  if (createdFrom || createdTo) {
    filter.createdAt = {};
    if (createdFrom) filter.createdAt.$gte = new Date(createdFrom);
    if (createdTo) filter.createdAt.$lte = new Date(createdTo);
  }

  if (search) {
    filter.$text = { $search: String(search) };
  }

  const sortField = sort || 'createdAt';
  const sortOrder = String(order).toLowerCase() === 'asc' ? 1 : -1;
  const sortObj = { [sortField]: sortOrder };

  return { filter, sort: sortObj, skip, limit: l, page: p };
}

module.exports = { buildQuery };
