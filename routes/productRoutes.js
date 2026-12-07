const router = require('express').Router();
const ctrl = require('../controllers/productController');
const v = require('../validators/productValidators');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { upload } = require('../middlewares/upload');

const uploadImage = upload('products').single('image');

router.use(authenticate, authorize('Commerce'));
router.get('/', v.list, validate, ctrl.list);
router.get('/:id', v.getById, validate, ctrl.getById);
router.post('/', uploadImage, v.create, validate, ctrl.create);
router.put('/:id', uploadImage, v.update, validate, ctrl.update);
router.delete('/:id', v.remove, validate, ctrl.remove);

module.exports = router;