const router = require('express').Router();
const ctrl = require('../controllers/orderController');
const v = require('../validators/orderValidators');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

const client = authorize('Client');
const commerce = authorize('Commerce');
const delivery = authorize('Delivery');

router.use(authenticate);

// Client
router.post('/', client, v.create, validate, ctrl.create);
router.get('/my-orders', client, v.list, validate, ctrl.myOrders);
router.get('/my-orders/:id', client, v.byId, validate, ctrl.myOrderDetail);

// Commerce
router.get('/commerce', commerce, v.list, validate, ctrl.commerceOrders);
router.get('/commerce/:id', commerce, v.byId, validate, ctrl.commerceOrderDetail);
router.patch('/:id/assign-delivery', commerce, v.byId, validate, ctrl.assignDelivery);

// Delivery
router.get('/delivery', delivery, v.list, validate, ctrl.deliveryOrders);
router.get('/delivery/:id', delivery, v.byId, validate, ctrl.deliveryOrderDetail);
router.patch('/:id/complete', delivery, v.byId, validate, ctrl.complete);

module.exports = router;