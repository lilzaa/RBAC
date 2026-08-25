const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const schemas = require('../validators/schemas');
const adminController = require('../controllers/adminController');

router.use(authenticate, authorize('admin'));

router.get('/users', validate(schemas.listQuery, 'query'), adminController.listUsers);
router.get('/users/:id', adminController.getUser);
router.patch('/users/:id/role', validate(schemas.updateRole, 'body'), adminController.updateRole);
router.patch('/users/:id/status', validate(schemas.updateStatus, 'body'), adminController.updateStatus);
router.delete('/users/:id', adminController.deleteUser);

router.get('/audit-logs', validate(schemas.auditQuery, 'query'), adminController.auditLogs);
router.get('/stats', adminController.stats);

module.exports = router;
