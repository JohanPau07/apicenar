const { Schema, model } = require('mongoose');
const toJSON = require('./plugins/toJSON');

const categorySchema = new Schema(
  {
    commerce: { type: Schema.Types.ObjectId, ref: 'Commerce', required: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

categorySchema.plugin(toJSON);

module.exports = model('Category', categorySchema);