const router = require('express').Router();
const ctrl = require('../controllers/catalogController');
const v = require('../validators/catalogValidators');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

const clientOnly = [authenticate, authorize('Client')];

router.get('/commerce-types', clientOnly, ctrl.listCommerceTypes);
router.get('/commerce', clientOnly, v.listCommerces, validate, ctrl.listCommerces);
router.get('/commerce/:commerceId/catalog', clientOnly, v.catalog, validate, ctrl.getCatalog);

module.exports = router;