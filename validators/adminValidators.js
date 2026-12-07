const { body, query } = require('express-validator');
const { idParam, isActiveQuery } = require('./commonValidators');

const required = (field) => body(field).trim().notEmpty().withMessage(`${field} is required`);

const adminFields = [
  required('firstName'),
  required('lastName'),
  required('userName'),
  required('email').isEmail().withMessage('email must be valid'),
  required('phone'),
];

const confirmMatches = body('confirmPassword')
  .custom((value, { req }) => value === req.body.password)
  .withMessage('password and confirmPassword must match');

module.exports = {
  list: [isActiveQuery],
  listDeliveries: [isActiveQuery, query('isAvailable').optional().isIn(['true', 'false']).withMessage('isAvailable must be true or false')],
  listCommerces: [isActiveQuery, query('commerceTypeId').optional().isMongoId().withMessage('commerceTypeId is invalid')],
  createAdmin: [
    ...adminFields,
    required('password').isLength({ min: 6 }).withMessage('password must be at least 6 characters'),
    required('confirmPassword'),
    confirmMatches,
  ],
  updateAdmin: [
    idParam(),
    ...adminFields,
    body('password').optional({ values: 'falsy' }).isLength({ min: 6 }).withMessage('password must be at least 6 characters'),
    body('confirmPassword').if(body('password').notEmpty()).notEmpty().withMessage('confirmPassword is required'),
    body('confirmPassword').if(body('password').notEmpty())
      .custom((value, { req }) => value === req.body.password).withMessage('password and confirmPassword must match'),
  ],
  updateStatus: [
    idParam(),
    body('isActive').exists().withMessage('isActive is required').bail()
      .isBoolean().withMessage('isActive must be true or false'),
  ],
};