const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Role = require('../models/Role');
const Commerce = require('../models/Commerce');
const CommerceType = require('../models/CommerceType');
const AppError = require('../utils/AppError');
const { randomToken, signJwt } = require('../utils/tokens');
const { sendMail } = require('../config/mailer');
const { filePath } = require('../middlewares/upload');
const { ROLES } = Role;

const ACTIVATION_HOURS = 24;
const RESET_HOURS = 1;
const hoursFromNow = (h) => new Date(Date.now() + h * 60 * 60 * 1000);

function findByUserNameOrEmail(value) {
  const v = String(value).trim().toLowerCase();
  return User.findOne({ $or: [{ userName: v }, { email: v }] });
}

async function ensureUnique(userName, email) {
  const u = userName.trim().toLowerCase();
  const e = email.trim().toLowerCase();
  const exists = await User.findOne({ $or: [{ userName: u }, { email: e }] });
  if (exists) throw new AppError(409, `${exists.userName === u ? 'userName' : 'email'} already exists`);
}

function sendActivationEmail(user) {
  return sendMail({
    to: user.email,
    subject: 'Activa tu cuenta de ApiCenar',
    html: `<h2>Bienvenido a ApiCenar, ${user.userName}</h2>
      <p>Tu token de activación es:</p><p><b>${user.activationToken}</b></p>
      <p>Envíalo en POST /api/auth/confirm-email. Vence en ${ACTIVATION_HOURS} horas.</p>`,
  });
}

function registerResponse(user, roleName, emailSent) {
  return {
    message: 'User registered. Check your email to activate your account',
    emailSent,
    user: { id: user.id, userName: user.userName, email: user.email, role: roleName, isActive: user.isActive },
  };
}

// POST /api/auth/login
exports.login = async (req, res) => {
  const { userNameOrEmail, password } = req.body;
  const user = await findByUserNameOrEmail(userNameOrEmail).populate('role');

  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError(401, 'Invalid credentials');
  }
  if (!user.isActive) {
    throw new AppError(401, 'Your account is inactive. Check your email or contact an administrator');
  }

  const { token, expiresAt } = signJwt(user, user.role.name);
  res.json({
    token,
    expiresAt,
    user: { id: user.id, userName: user.userName, email: user.email, role: user.role.name },
  });
};

// POST /api/auth/register-client y /register-delivery
async function registerWithRole(req, res, roleName) {
  const { firstName, lastName, userName, email, password, phone } = req.body;
  await ensureUnique(userName, email);
  const role = await Role.findOne({ name: roleName });

  const user = await User.create({
    firstName,
    lastName,
    userName,
    email,
    phone,
    password: await bcrypt.hash(password, 10),
    profileImage: filePath('users', req.file),
    role: role._id,
    isActive: false,
    isAvailable: true,
    activationToken: randomToken(),
    activationTokenExpires: hoursFromNow(ACTIVATION_HOURS),
  });

  const emailSent = await sendActivationEmail(user);
  res.status(201).json(registerResponse(user, roleName, emailSent));
}

exports.registerClient = (req, res) => registerWithRole(req, res, ROLES.CLIENT);
exports.registerDelivery = (req, res) => registerWithRole(req, res, ROLES.DELIVERY);

// POST /api/auth/register-commerce
exports.registerCommerce = async (req, res) => {
  const { userName, email, password, phone, name, description, openingTime, closingTime, commerceTypeId } = req.body;

  const type = await CommerceType.findById(commerceTypeId);
  if (!type) throw new AppError(400, 'commerceTypeId does not exist');
  await ensureUnique(userName, email);
  const role = await Role.findOne({ name: ROLES.COMMERCE });

  const user = await User.create({
    firstName: name,
    userName,
    email,
    phone,
    password: await bcrypt.hash(password, 10),
    role: role._id,
    isActive: false,
    activationToken: randomToken(),
    activationTokenExpires: hoursFromNow(ACTIVATION_HOURS),
  });

  try {
    await Commerce.create({
      user: user._id,
      name,
      description,
      openingTime,
      closingTime,
      commerceType: type._id,
      logo: filePath('commerces', req.file),
      isActive: false,
    });
  } catch (err) {
    await User.deleteOne({ _id: user._id });
    throw err;
  }

  const emailSent = await sendActivationEmail(user);
  res.status(201).json(registerResponse(user, ROLES.COMMERCE, emailSent));
};

// POST /api/auth/confirm-email
exports.confirmEmail = async (req, res) => {
  const user = await User.findOne({ activationToken: req.body.token });
  if (!user) throw new AppError(404, 'Activation token not found');
  if (!user.activationTokenExpires || user.activationTokenExpires < new Date()) {
    throw new AppError(400, 'Activation token is invalid or expired');
  }

  user.isActive = true;
  user.activationToken = null;
  user.activationTokenExpires = null;
  await user.save();
  await Commerce.updateOne({ user: user._id }, { isActive: true });

  res.json({ message: 'Account confirmed successfully. You can now log in' });
};

// POST /api/auth/forgot-password
exports.forgotPassword = async (req, res) => {
  const user = await findByUserNameOrEmail(req.body.userNameOrEmail);

  if (user) {
    user.resetToken = randomToken();
    user.resetTokenExpires = hoursFromNow(RESET_HOURS);
    await user.save();
    await sendMail({
      to: user.email,
      subject: 'Restablece tu contraseña de ApiCenar',
      html: `<p>Tu token para restablecer la contraseña es:</p><p><b>${user.resetToken}</b></p>
        <p>Envíalo en POST /api/auth/reset-password. Vence en ${RESET_HOURS} hora.</p>`,
    });
  }

  res.json({ message: 'If the user exists, a password reset email has been sent' });
};

// POST /api/auth/reset-password
exports.resetPassword = async (req, res) => {
  const user = await User.findOne({ resetToken: req.body.token, resetTokenExpires: { $gt: new Date() } });
  if (!user) throw new AppError(400, 'Reset token is invalid or expired');

  user.password = await bcrypt.hash(req.body.password, 10);
  user.resetToken = null;
  user.resetTokenExpires = null;
  await user.save();

  res.json({ message: 'Password updated successfully' });
};