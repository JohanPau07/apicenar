const { Schema, model } = require('mongoose');
const toJSON = require('./plugins/toJSON');

const ROLES = Object.freeze({
  ADMIN: 'Admin',
  CLIENT: 'Client',
  DELIVERY: 'Delivery',
  COMMERCE: 'Commerce',
});

const roleSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, enum: Object.values(ROLES) },
    description: { type: String, default: '' },
  },
  { timestamps: true }
);

roleSchema.plugin(toJSON);

module.exports = model('Role', roleSchema);
module.exports.ROLES = ROLES;