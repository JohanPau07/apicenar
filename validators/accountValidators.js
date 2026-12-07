const { body } = require('express-validator');

const optionalText = (field) =>
  body(field).optional().trim().notEmpty().withMessage(`${field} cannot be empty`);

const timeRule = (field) =>
  optionalText(field).matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage(`${field} must be in HH:mm format`);

const userRules = [optionalText('firstName'), optionalText('lastName'), optionalText('phone')];

const commerceRules = [
  optionalText('email').isEmail().withMessage('email must be valid'),
  optionalText('phone'),
  timeRule('openingTime'),
  timeRule('closingTime'),
];

// Elige las reglas según el rol del usuario autenticado
async function updateProfile(req, res, next) {
  const rules = req.user.role === 'Commerce' ? commerceRules : userRules;
  await Promise.all(rules.map((rule) => rule.run(req)));
  next();
}

module.exports = { updateProfile };