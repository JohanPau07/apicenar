const { body, param } = require('express-validator');

const keyParam = param('key').trim().notEmpty().withMessage('key is required');

const update = [
  keyParam,
  body('value').exists({ values: 'null' }).withMessage('value is required')
    .bail().custom((v) => String(v).trim() !== '').withMessage('value is required'),
  body('key').optional()
    .custom((v, { req }) => String(v).toUpperCase() === req.params.key.toUpperCase())
    .withMessage('key in body must match key in URL'),
];

module.exports = { getByKey: [keyParam], update };