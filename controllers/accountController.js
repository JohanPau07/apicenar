const User = require('../models/User');
const Commerce = require('../models/Commerce');
const AppError = require('../utils/AppError');
const { filePath, deleteFile } = require('../middlewares/upload');

async function buildProfile(userId) {
  const user = await User.findById(userId).populate('role');
  const profile = {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    userName: user.userName,
    email: user.email,
    phone: user.phone,
    profileImage: user.profileImage,
    role: user.role.name,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };

  if (user.role.name === 'Delivery') profile.isAvailable = user.isAvailable;
  if (user.role.name === 'Commerce') {
    profile.commerce = await Commerce.findOne({ user: user._id }).populate('commerceType', 'name icon');
  }
  return profile;
}

// GET /api/account/me
exports.getMe = async (req, res) => {
  res.json(await buildProfile(req.user.id));
};

// PATCH /api/account/me
exports.updateMe = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (user.isDefault) throw new AppError(403, 'The default admin cannot be modified');

  if (req.user.role === 'Commerce') {
    const commerce = await Commerce.findOne({ user: user._id });
    const { email, phone, openingTime, closingTime } = req.body;

    if (email && email.toLowerCase() !== user.email) {
      const taken = await User.exists({ email: email.toLowerCase(), _id: { $ne: user._id } });
      if (taken) throw new AppError(409, 'email already exists');
      user.email = email;
    }
    if (phone) user.phone = phone;
    if (openingTime) commerce.openingTime = openingTime;
    if (closingTime) commerce.closingTime = closingTime;
    if (req.file) {
      deleteFile(commerce.logo);
      commerce.logo = filePath('commerces', req.file);
    }
    await user.save();
    await commerce.save();
  } else {
    ['firstName', 'lastName', 'phone'].forEach((field) => {
      if (req.body[field] !== undefined) user[field] = req.body[field];
    });
    if (req.file) {
      deleteFile(user.profileImage);
      user.profileImage = filePath('users', req.file);
    }
    await user.save();
  }

  res.json(await buildProfile(user._id));
};