const { param, query } = require('express-validator');

const idParam = (name = 'id') => param(name).isMongoId().withMessage(`${name} is invalid`);

const isActiveQuery = query('isActive')
  .optional()
  .isIn(['true', 'false'])
  .withMessage('isActive must be true or false');

module.exports = { idParam, isActiveQuery };