const Joi = require('joi');

const passwordPolicy = Joi.string()
  .min(8)
  .max(128)
  .pattern(/[A-Z]/, 'uppercase')
  .pattern(/[a-z]/, 'lowercase')
  .pattern(/[0-9]/, 'number')
  .message({
    'string.min': 'Password must be at least 8 characters',
    'string.max': 'Password must be at most 128 characters',
    'string.pattern.name': 'Password must contain a {#name}',
  });

const register = Joi.object({
  name: Joi.string().min(2).max(50).required(),
  email: Joi.string().email().required(),
  password: passwordPolicy.required(),
  role: Joi.string().valid('user', 'admin').default('user'),
});

const login = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const refreshToken = Joi.object({
  refreshToken: Joi.string().required(),
});

const forgotPassword = Joi.object({
  email: Joi.string().email().required(),
});

const resetPassword = Joi.object({
  token: Joi.string().required(),
  password: passwordPolicy.required(),
});

const updateProfile = Joi.object({
  name: Joi.string().min(2).max(50),
  email: Joi.string().email(),
}).or('name', 'email');

const changePassword = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: passwordPolicy.required(),
});

const createResource = Joi.object({
  title: Joi.string().min(3).max(120).required(),
  description: Joi.string().max(2000).allow(''),
  status: Joi.string().valid('draft', 'published', 'archived'),
  category: Joi.string().max(60),
  tags: Joi.array().items(Joi.string().max(30)).max(20),
});

const updateResource = Joi.object({
  title: Joi.string().min(3).max(120),
  description: Joi.string().max(2000).allow(''),
  status: Joi.string().valid('draft', 'published', 'archived'),
  category: Joi.string().max(60),
  tags: Joi.array().items(Joi.string().max(30)).max(20),
}).or('title', 'description', 'status', 'category', 'tags');

const bulkStatus = Joi.object({
  ids: Joi.array().items(Joi.string().hex().length(24)).min(1).max(500).required(),
  status: Joi.string().valid('draft', 'published', 'archived').required(),
});

const bulkDelete = Joi.object({
  ids: Joi.array().items(Joi.string().hex().length(24)).min(1).max(500).required(),
});

const updateRole = Joi.object({
  role: Joi.string().valid('user', 'admin').required(),
});

const updateStatus = Joi.object({
  isActive: Joi.boolean().required(),
});

const listQuery = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  sort: Joi.string().default('createdAt'),
  order: Joi.string().valid('asc', 'desc').default('desc'),
  search: Joi.string().allow(''),
  status: Joi.string().valid('draft', 'published', 'archived'),
  category: Joi.string(),
  tags: Joi.string(),
  createdFrom: Joi.date().iso(),
  createdTo: Joi.date().iso(),
});

const auditQuery = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  userId: Joi.string().hex().length(24),
  action: Joi.string(),
  module: Joi.string(),
  createdFrom: Joi.date().iso(),
  createdTo: Joi.date().iso(),
});

module.exports = {
  register,
  login,
  refreshToken,
  forgotPassword,
  resetPassword,
  updateProfile,
  changePassword,
  createResource,
  updateResource,
  bulkStatus,
  bulkDelete,
  updateRole,
  updateStatus,
  listQuery,
  auditQuery,
};
