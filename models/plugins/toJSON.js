module.exports = function toJSONPlugin(schema) {
  const hidden = ['password', 'activationToken', 'activationTokenExpires', 'resetToken', 'resetTokenExpires'];

  schema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform: (doc, ret) => {
      ret.id = ret._id ? ret._id.toString() : ret.id;
      delete ret._id;
      hidden.forEach((field) => delete ret[field]);
      return ret;
    },
  });
};