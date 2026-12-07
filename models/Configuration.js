const { Schema, model } = require('mongoose');
const toJSON = require('./plugins/toJSON');

const configurationSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, uppercase: true, trim: true },
    value: { type: String, required: true },
    type: { type: String, enum: ['number', 'string', 'boolean'], default: 'string' },
    description: { type: String, default: '' },
  },
  { timestamps: true }
);

configurationSchema.plugin(toJSON);

module.exports = model('Configuration', configurationSchema);