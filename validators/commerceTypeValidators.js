const { body } = require('express-validator');
const { idParam, isActiveQuery } = require('./commonValidators');

const name = body('name').trim().notEmpty().withMessage('name is required');
const description = body('description').optional().trim();
const isActive = body('isActive').optional().isIn(['true', 'false']).withMessage('isActive must be true or false');
const iconRequired = body('icon').custom((v, { req }) => !!req.file).withMessage('icon is required');

module.exports = {
  list: [isActiveQuery],
  getById: [idParam()],
  create: [name, description, iconRequired],
  update: [idParam(), name, description, isActive],
  remove: [idParam()],
};