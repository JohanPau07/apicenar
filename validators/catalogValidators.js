const { query } = require('express-validator');
const { idParam } = require('./commonValidators');

module.exports = {
  listCommerces: [query('commerceTypeId').optional().isMongoId().withMessage('commerceTypeId is invalid')],
  catalog: [idParam('commerceId')],
};