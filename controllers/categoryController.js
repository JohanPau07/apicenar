const Category = require('../models/Category');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const getMyCommerce = require('../utils/currentCommerce');
const { getPagination, paged, searchRegex } = require('../utils/pagination');
const { deleteFile } = require('../middlewares/upload');

async function countProducts(categoryIds) {
  const rows = await Product.aggregate([
    { $match: { category: { $in: categoryIds } } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [r._id.toString(), r.count]));
}

async function findMine(id, commerceId) {
  const category = await Category.findOne({ _id: id, commerce: commerceId });
  if (!category) throw new AppError(404, 'Category not found');
  return category;
}

// GET /api/categories
exports.list = async (req, res) => {
  const commerce = await getMyCommerce(req.user.id);
  const p = getPagination(req.query, ['name', 'createdAt']);
  const filter = { commerce: commerce._id };
  const rx = searchRegex(req.query.search);
  if (rx) filter.$or = [{ name: rx }, { description: rx }];

  const [items, total] = await Promise.all([
    Category.find(filter).sort(p.sort).skip(p.skip).limit(p.pageSize),
    Category.countDocuments(filter),
  ]);
  const counts = await countProducts(items.map((c) => c._id));
  const data = items.map((c) => ({ ...c.toJSON(), productsCount: counts.get(c.id) || 0 }));
  res.json(paged(data, total, p));
};

// GET /api/categories/:id
exports.getById = async (req, res) => {
  const commerce = await getMyCommerce(req.user.id);
  const category = await findMine(req.params.id, commerce._id);
  const productsCount = await Product.countDocuments({ category: category._id });
  res.json({ ...category.toJSON(), productsCount });
};

// POST /api/categories
exports.create = async (req, res) => {
  const commerce = await getMyCommerce(req.user.id);
  const category = await Category.create({
    commerce: commerce._id,
    name: req.body.name,
    description: req.body.description,
  });
  res.status(201).json({ ...category.toJSON(), productsCount: 0 });
};

// PUT /api/categories/:id
exports.update = async (req, res) => {
  const commerce = await getMyCommerce(req.user.id);
  const category = await findMine(req.params.id, commerce._id);
  category.name = req.body.name;
  category.description = req.body.description;
  await category.save();
  const productsCount = await Product.countDocuments({ category: category._id });
  res.json({ ...category.toJSON(), productsCount });
};

// DELETE /api/categories/:id  (también elimina sus productos)
exports.remove = async (req, res) => {
  const commerce = await getMyCommerce(req.user.id);
  const category = await findMine(req.params.id, commerce._id);

  const products = await Product.find({ category: category._id }, 'image');
  await Product.deleteMany({ category: category._id });
  products.forEach((p) => deleteFile(p.image));
  await category.deleteOne();

  res.status(204).end();
};