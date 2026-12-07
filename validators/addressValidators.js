const { body } = require('express-validator');
const { idParam } = require('./commonValidators');

const fields = ['label', 'street', 'sector', 'city', 'reference'].map((field) =>
  body(field).trim().notEmpty().withMessage(`${field} is required`)
);

module.exports = {
  getById: [idParam()],
  create: fields,
  update: [idParam(), ...fields],
  remove: [idParam()],
};