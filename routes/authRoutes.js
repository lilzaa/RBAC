const express = require('express');
const router = express.Router();
const { authLimiter } = require('../middlewares/rateLimit');
const validate = require('../middlewares/validate');
const schemas = require('../validators/schemas');
const authController = require('../controllers/authController');

router.post('/register', authLimiter, validate(schemas.register, 'body'), authController.register);
router.post('/login', authLimiter, validate(schemas.login, 'body'), authController.login);
router.post('/refresh-token', validate(schemas.refreshToken, 'body'), authController.refresh);
router.post('/logout', validate(schemas.refreshToken, 'body'), authController.logout);
router.post('/forgot-password', authLimiter, validate(schemas.forgotPassword, 'body'), authController.forgotPassword);
router.post('/reset-password', validate(schemas.resetPassword, 'body'), authController.resetPassword);
router.get('/verify-email/:token', authController.verifyEmail);

module.exports = router;
