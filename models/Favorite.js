const { Schema, model } = require('mongoose');
const toJSON = require('./plugins/toJSON');

const favoriteSchema = new Schema(
  {
    client: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    commerce: { type: Schema.Types.ObjectId, ref: 'Commerce', required: true },
  },
  { timestamps: true }
);

favoriteSchema.index({ client: 1, commerce: 1 }, { unique: true });
favoriteSchema.plugin(toJSON);

module.exports = model('Favorite', favoriteSchema);