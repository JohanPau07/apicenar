const { body } = require('express-validator');
const { idParam } = require('./commonValidators');

module.exports = {
  add: [body('commerceId').trim().notEmpty().withMessage('commerceId is required').bail()
    .isMongoId().withMessage('commerceId is invalid')],
  remove: [idParam('commerceId')],
};