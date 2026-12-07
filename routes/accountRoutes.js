const router = require('express').Router();
const ctrl = require('../controllers/accountController');
const v = require('../validators/accountValidators');
const validate = require('../middlewares/validate');
const { authenticate } = require('../middlewares/auth');
const { upload } = require('../middlewares/upload');

// Commerce sube "logo"; los demás roles suben "profileImage"
const uploadByRole = (req, res, next) =>
  req.user.role === 'Commerce'
    ? upload('commerces').single('logo')(req, res, next)
    : upload('users').single('profileImage')(req, res, next);

router.use(authenticate);
router.get('/me', ctrl.getMe);
router.patch('/me', uploadByRole, v.updateProfile, validate, ctrl.updateMe);

module.exports = router;