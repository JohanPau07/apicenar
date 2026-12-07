const { body, query } = require('express-validator');
const { idParam, isActiveQuery } = require('./commonValidators');

const fields = [
  body('name').trim().notEmpty().withMessage('name is required'),
  body('description').trim().notEmpty().withMessage('description is required'),
  body('price').trim().notEmpty().withMessage('price is required').bail()
    .isFloat({ gt: 0 }).withMessage('price must be a number greater than 0'),
  body('categoryId').trim().notEmpty().withMessage('categoryId is required').bail()
    .isMongoId().withMessage('categoryId is invalid'),
];

const imageRequired = body('image').custom((v, { req }) => !!req.file).withMessage('image is required');

module.exports = {
  list: [
    isActiveQuery,
    query('categoryId').optional().isMongoId().withMessage('categoryId is invalid'),
    query('minPrice').optional().isFloat({ min: 0 }).withMessage('minPrice must be a number'),
    query('maxPrice').optional().isFloat({ min: 0 }).withMessage('maxPrice must be a number'),
  ],
  getById: [idParam()],
  create: [...fields, imageRequired],
  update: [
    idParam(),
    ...fields,
    body('isActive').optional().isIn(['true', 'false']).withMessage('isActive must be true or false'),
  ],
  remove: [idParam()],
};