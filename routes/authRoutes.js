const router = require('express').Router();
const ctrl = require('../controllers/authController');
const v = require('../validators/authValidators');
const validate = require('../middlewares/validate');
const { upload } = require('../middlewares/upload');

router.post('/login', v.login, validate, ctrl.login);
router.post('/register-client', upload('users').single('profileImage'), v.registerUser, validate, ctrl.registerClient);
router.post('/register-delivery', upload('users').single('profileImage'), v.registerUser, validate, ctrl.registerDelivery);
router.post('/register-commerce', upload('commerces').single('logo'), v.registerCommerce, validate, ctrl.registerCommerce);
router.post('/confirm-email', v.confirmEmail, validate, ctrl.confirmEmail);
router.post('/forgot-password', v.forgotPassword, validate, ctrl.forgotPassword);
router.post('/reset-password', v.resetPassword, validate, ctrl.resetPassword);

module.exports = router;