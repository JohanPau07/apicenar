const { Schema, model } = require('mongoose');
const toJSON = require('./plugins/toJSON');

const ORDER_STATUS = Object.freeze({
  PENDING: 'Pending',
  IN_PROGRESS: 'InProgress',
  COMPLETED: 'Completed',
});

const orderItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    image: { type: String, default: null },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true },
  },
  { _id: false }
);

const orderSchema = new Schema(
  {
    client: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    commerce: { type: Schema.Types.ObjectId, ref: 'Commerce', required: true },
    address: { type: Schema.Types.ObjectId, ref: 'Address', required: true },
    deliveryAddress: {
      label: String,
      street: String,
      sector: String,
      city: String,
      reference: String,
    },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true },
    itbisPercentage: { type: Number, required: true },
    itbisAmount: { type: Number, required: true },
    total: { type: Number, required: true },
    status: { type: String, enum: Object.values(ORDER_STATUS), default: ORDER_STATUS.PENDING },
    delivery: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    assignedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

orderSchema.plugin(toJSON);

module.exports = model('Order', orderSchema);
module.exports.ORDER_STATUS = ORDER_STATUS;