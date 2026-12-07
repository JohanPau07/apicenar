const { body } = require('express-validator');
const { idParam } = require('./commonValidators');

const fields = [
  body('name').trim().notEmpty().withMessage('name is required'),
  body('description').trim().notEmpty().withMessage('description is required'),
];

module.exports = {
  getById: [idParam()],
  create: fields,
  update: [idParam(), ...fields],
  remove: [idParam()],
};