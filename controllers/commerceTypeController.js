const CommerceType = require('../models/CommerceType');
const Commerce = require('../models/Commerce');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Favorite = require('../models/Favorite');
const AppError = require('../utils/AppError');
const { getPagination, paged, searchRegex } = require('../utils/pagination');
const { filePath, deleteFile } = require('../middlewares/upload');

async function countCommerces(typeIds) {
  const rows = await Commerce.aggregate([
    { $match: { commerceType: { $in: typeIds } } },
    { $group: { _id: '$commerceType', count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [r._id.toString(), r.count]));
}

async function findOr404(id) {
  const type = await CommerceType.findById(id);
  if (!type) throw new AppError(404, 'Commerce type not found');
  return type;
}

// GET /api/admin/commerce-types
exports.list = async (req, res) => {
  const p = getPagination(req.query, ['name', 'createdAt'], 'createdAt');
  const filter = {};
  const rx = searchRegex(req.query.search);
  if (rx) filter.$or = [{ name: rx }, { description: rx }];
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';

  const [items, total] = await Promise.all([
    CommerceType.find(filter).sort(p.sort).skip(p.skip).limit(p.pageSize),
    CommerceType.countDocuments(filter),
  ]);
  const counts = await countCommerces(items.map((i) => i._id));
  const data = items.map((i) => ({ ...i.toJSON(), commercesCount: counts.get(i.id) || 0 }));

  res.json(paged(data, total, p));
};

// GET /api/admin/commerce-types/:id
exports.getById = async (req, res) => {
  const type = await findOr404(req.params.id);
  const commercesCount = await Commerce.countDocuments({ commerceType: type._id });
  res.json({ ...type.toJSON(), commercesCount });
};

// POST /api/admin/commerce-types
exports.create = async (req, res) => {
  const type = await CommerceType.create({
    name: req.body.name,
    description: req.body.description,
    icon: filePath('commerce-types', req.file),
  });
  res.status(201).json(type);
};

// PUT /api/admin/commerce-types/:id
exports.update = async (req, res) => {
  const type = await findOr404(req.params.id);
  type.name = req.body.name;
  if (req.body.description !== undefined) type.description = req.body.description;
  if (req.body.isActive !== undefined) type.isActive = req.body.isActive === 'true';
  if (req.file) {
    deleteFile(type.icon);
    type.icon = filePath('commerce-types', req.file);
  }
  await type.save();
  res.json(type);
};

// DELETE /api/admin/commerce-types/:id  (hard delete en cascada)
exports.remove = async (req, res) => {
  const type = await findOr404(req.params.id);

  const commerces = await Commerce.find({ commerceType: type._id });
  const commerceIds = commerces.map((c) => c._id);
  const userIds = commerces.map((c) => c.user);

  const products = await Product.find({ commerce: { $in: commerceIds } }, 'image');
  const users = await User.find({ _id: { $in: userIds } }, 'profileImage');

  // Liberar deliveries que tenían pedidos en proceso de estos comercios
  const activeOrders = await Order.find({ commerce: { $in: commerceIds }, status: 'InProgress' }, 'delivery');
  await User.updateMany({ _id: { $in: activeOrders.map((o) => o.delivery) } }, { isAvailable: true });

  await Promise.all([
    Product.deleteMany({ commerce: { $in: commerceIds } }),
    Category.deleteMany({ commerce: { $in: commerceIds } }),
    Order.deleteMany({ commerce: { $in: commerceIds } }),
    Favorite.deleteMany({ commerce: { $in: commerceIds } }),
    Commerce.deleteMany({ _id: { $in: commerceIds } }),
    User.deleteMany({ _id: { $in: userIds } }),
  ]);

  products.forEach((p) => deleteFile(p.image));
  commerces.forEach((c) => deleteFile(c.logo));
  users.forEach((u) => deleteFile(u.profileImage));
  deleteFile(type.icon);
  await type.deleteOne();

  res.status(204).end();
};