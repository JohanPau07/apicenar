const router = require('express').Router();
const ctrl = require('../controllers/addressController');
const v = require('../validators/addressValidators');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('Client'));
router.get('/', ctrl.list);
router.get('/:id', v.getById, validate, ctrl.getById);
router.post('/', v.create, validate, ctrl.create);
router.put('/:id', v.update, validate, ctrl.update);
router.delete('/:id', v.remove, validate, ctrl.remove);

module.exports = router;