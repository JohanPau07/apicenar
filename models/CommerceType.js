const { Schema, model } = require('mongoose');
const toJSON = require('./plugins/toJSON');

const commerceTypeSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    icon: { type: String, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

commerceTypeSchema.plugin(toJSON);

module.exports = model('CommerceType', commerceTypeSchema);