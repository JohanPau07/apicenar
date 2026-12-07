const router = require('express').Router();

router.use('/auth', require('./authRoutes'));
router.use('/account', require('./accountRoutes'));
router.use('/admin/commerce-types', require('./commerceTypeRoutes'));
router.use('/configurations', require('./configurationRoutes'));
router.use('/admin', require('./adminRoutes'));
router.use('/categories', require('./categoryRoutes'));
router.use('/products', require('./productRoutes'));
router.use('/addresses', require('./addressRoutes'));
router.use('/favorites', require('./favoriteRoutes'));
router.use(require('./catalogRoutes'));
router.use('/orders', require('./orderRoutes'));

module.exports = router;