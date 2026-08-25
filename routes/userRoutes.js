const express = require('express');
const router = express.Router();
const { authenticate } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const schemas = require('../validators/schemas');
const userController = require('../controllers/userController');

router.use(authenticate);

router.get('/me', userController.getMe);
router.patch('/me', validate(schemas.updateProfile, 'body'), userController.updateMe);
router.patch('/me/password', validate(schemas.changePassword, 'body'), userController.changePassword);
router.delete('/me', userController.deleteMe);

module.exports = router;
