const router = require('express').Router();
const ctrl = require('../controllers/favoriteController');
const v = require('../validators/favoriteValidators');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('Client'));
router.get('/', ctrl.list);
router.post('/', v.add, validate, ctrl.add);
router.delete('/:commerceId', v.remove, validate, ctrl.remove);

module.exports = router;