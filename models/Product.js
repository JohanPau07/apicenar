const { Schema, model } = require('mongoose');
const toJSON = require('./plugins/toJSON');

const productSchema = new Schema(
  {
    commerce: { type: Schema.Types.ObjectId, ref: 'Commerce', required: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    image: { type: String, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

productSchema.plugin(toJSON);

module.exports = model('Product', productSchema);