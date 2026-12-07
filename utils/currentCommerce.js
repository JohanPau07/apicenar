const Commerce = require('../models/Commerce');
const AppError = require('./AppError');

// Devuelve el comercio del usuario autenticado (rol Commerce)
async function getMyCommerce(userId) {
  const commerce = await Commerce.findOne({ user: userId });
  if (!commerce) throw new AppError(404, 'Commerce profile not found for this user');
  return commerce;
}

module.exports = getMyCommerce;