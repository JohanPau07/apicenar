const { Schema, model } = require('mongoose');
const toJSON = require('./plugins/toJSON');

const commerceSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    openingTime: { type: String, required: true },
    closingTime: { type: String, required: true },
    commerceType: { type: Schema.Types.ObjectId, ref: 'CommerceType', required: true },
    logo: { type: String, default: null },
    isActive: { type: Boolean, default: false },
  },
  { timestamps: true }
);

commerceSchema.plugin(toJSON);

module.exports = model('Commerce', commerceSchema);