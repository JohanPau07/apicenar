const { Schema, model } = require('mongoose');
const toJSON = require('./plugins/toJSON');

const addressSchema = new Schema(
  {
    client: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    label: { type: String, required: true, trim: true },
    street: { type: String, required: true, trim: true },
    sector: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    reference: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

addressSchema.plugin(toJSON);

module.exports = model('Address', addressSchema);