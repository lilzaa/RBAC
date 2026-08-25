const { sendSuccess } = require('../utils/response');
const catchAsync = require('../utils/catchAsync');
const userService = require('../services/userService');

function reqInfo(req) {
  return { ip: req.ip, ua: req.headers['user-agent'] };
}

const getMe = catchAsync(async (req, res) => {
  const user = await userService.getMe(req.user._id);
  return sendSuccess(res, { statusCode: 200, message: 'Profile fetched', data: { user } });
});

const updateMe = catchAsync(async (req, res) => {
  const user = await userService.updateProfile(req.user._id, req.body, reqInfo(req));
  return sendSuccess(res, { statusCode: 200, message: 'Profile updated', data: { user } });
});

const changePassword = catchAsync(async (req, res) => {
  await userService.changePassword(req.user._id, req.body, reqInfo(req));
  return sendSuccess(res, { statusCode: 200, message: 'Password changed. Please log in again.', data: null });
});

const deleteMe = catchAsync(async (req, res) => {
  await userService.deleteMe(req.user._id, reqInfo(req));
  return sendSuccess(res, { statusCode: 200, message: 'Account deleted', data: null });
});

module.exports = { getMe, updateMe, changePassword, deleteMe };
