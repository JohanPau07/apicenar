const router = require('express').Router();
const ctrl = require('../controllers/adminController');
const v = require('../validators/adminValidators');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('Admin'));

router.get('/dashboard', ctrl.dashboard);

router.get('/users/clients', v.list, validate, ctrl.listClients);
router.get('/users/deliveries', v.listDeliveries, validate, ctrl.listDeliveries);
router.get('/users/commerces', v.listCommerces, validate, ctrl.listCommerces);
router.get('/users/admins', v.list, validate, ctrl.listAdmins);
router.post('/users/admins', v.createAdmin, validate, ctrl.createAdmin);
router.put('/users/admins/:id', v.updateAdmin, validate, ctrl.updateAdmin);
router.patch('/users/:id/status', v.updateStatus, validate, ctrl.updateStatus);

module.exports = router;