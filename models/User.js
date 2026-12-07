const { Schema, model } = require('mongoose');
const toJSON = require('./plugins/toJSON');

const userSchema = new Schema(
  {
    firstName: { type: String, trim: true },
    lastName: { type: String, trim: true },
    userName: { type: String, required: true, unique: true, trim: true, lowercase: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: true },
    phone: { type: String, trim: true },
    profileImage: { type: String, default: null },
    role: { type: Schema.Types.ObjectId, ref: 'Role', required: true },
    isActive: { type: Boolean, default: false },
    isDefault: { type: Boolean, default: false },
    isAvailable: { type: Boolean, default: true },
    activationToken: { type: String, default: null },
    activationTokenExpires: { type: Date, default: null },
    resetToken: { type: String, default: null },
    resetTokenExpires: { type: Date, default: null },
  },
  { timestamps: true }
);

userSchema.plugin(toJSON);

module.exports = model('User', userSchema);