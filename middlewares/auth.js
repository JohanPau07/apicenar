const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');

async function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new AppError(401, 'Unauthorized: token required'));
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return next(new AppError(401, 'Unauthorized: invalid or expired token'));
  }

  const user = await User.findById(payload.id).populate('role');
  if (!user || !user.isActive) {
    return next(new AppError(401, 'Unauthorized: user not found or inactive'));
  }

  req.user = { id: user._id.toString(), role: user.role.name, userName: user.userName, isDefault: user.isDefault };
  next();
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, 'Forbidden: you do not have permission for this resource'));
    }
    next();
  };
}

module.exports = { authenticate, authorize };