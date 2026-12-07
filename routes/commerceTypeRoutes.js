const router = require('express').Router();
const ctrl = require('../controllers/commerceTypeController');
const v = require('../validators/commerceTypeValidators');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { upload } = require('../middlewares/upload');

const uploadIcon = upload('commerce-types').single('icon');

router.use(authenticate, authorize('Admin'));
router.get('/', v.list, validate, ctrl.list);
router.get('/:id', v.getById, validate, ctrl.getById);
router.post('/', uploadIcon, v.create, validate, ctrl.create);
router.put('/:id', uploadIcon, v.update, validate, ctrl.update);
router.delete('/:id', v.remove, validate, ctrl.remove);

module.exports = router;