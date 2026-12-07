const router = require('express').Router();
const ctrl = require('../controllers/configurationController');
const v = require('../validators/configurationValidators');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('Admin'));
router.get('/', ctrl.list);
router.get('/:key', v.getByKey, validate, ctrl.getByKey);
router.put('/:key', v.update, validate, ctrl.update);

module.exports = router;