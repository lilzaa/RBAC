const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const schemas = require('../validators/schemas');
const resourceController = require('../controllers/resourceController');

router.use(authenticate);

router
  .route('/')
  .get(validate(schemas.listQuery, 'query'), resourceController.list)
  .post(validate(schemas.createResource, 'body'), resourceController.create);

router
  .route('/:id')
  .get(resourceController.getOne)
  .put(validate(schemas.updateResource, 'body'), resourceController.update)
  .patch(validate(schemas.updateResource, 'body'), resourceController.update)
  .delete(resourceController.remove);

// Admin-only bulk + export
router.post('/bulk/status', authorize('admin'), validate(schemas.bulkStatus, 'body'), resourceController.bulkStatus);
router.post('/bulk/delete', authorize('admin'), validate(schemas.bulkDelete, 'body'), resourceController.bulkDelete);
router.get('/export/all', authorize('admin'), resourceController.exportAll);

module.exports = router;
