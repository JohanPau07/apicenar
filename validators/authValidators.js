const { body } = require('express-validator');

const required = (field) => body(field).trim().notEmpty().withMessage(`${field} is required`);

const requireFile = (field) =>
  body(field).custom((v, { req }) => !!req.file).withMessage(`${field} is required`);

const passwordRules = [
  required('password').isLength({ min: 6 }).withMessage('password must be at least 6 characters'),
  required('confirmPassword')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('password and confirmPassword must match'),
];

const timeRule = (field) =>
  required(field).matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage(`${field} must be in HH:mm format`);

const login = [required('userNameOrEmail'), required('password')];

const registerUser = [
  required('firstName'),
  required('lastName'),
  required('userName'),
  required('email').isEmail().withMessage('email must be valid'),
  required('phone'),
  ...passwordRules,
  requireFile('profileImage'),
];

const registerCommerce = [
  required('userName'),
  required('email').isEmail().withMessage('email must be valid'),
  required('name'),
  body('description').optional().trim(),
  required('phone'),
  timeRule('openingTime'),
  timeRule('closingTime'),
  required('commerceTypeId').isMongoId().withMessage('commerceTypeId is invalid'),
  ...passwordRules,
  requireFile('logo'),
];

const confirmEmail = [required('token')];
const forgotPassword = [required('userNameOrEmail')];
const resetPassword = [required('token'), ...passwordRules];

module.exports = { login, registerUser, registerCommerce, confirmEmail, forgotPassword, resetPassword };