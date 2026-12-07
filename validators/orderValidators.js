const { body, query } = require('express-validator');
const { idParam } = require('./commonValidators');

const statusQuery = query('status').optional()
  .isIn(['Pending', 'InProgress', 'Completed']).withMessage('status must be Pending, InProgress or Completed');

module.exports = {
  list: [statusQuery],
  byId: [idParam()],
  create: [
    body('addressId').trim().notEmpty().withMessage('addressId is required').bail()
      .isMongoId().withMessage('addressId is invalid'),
    body('items').isArray({ min: 1 }).withMessage('items must contain at least one item'),
    body('items.*.productId').isMongoId().withMessage('productId is invalid'),
    body('items.*.quantity').isInt({ gt: 0 }).withMessage('quantity must be greater than 0'),
  ],
};