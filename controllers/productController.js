const Product = require('../models/Product');
const Category = require('../models/Category');
const AppError = require('../utils/AppError');
const getMyCommerce = require('../utils/currentCommerce');
const { getPagination, paged, searchRegex } = require('../utils/pagination');
const { filePath, deleteFile } = require('../middlewares/upload');

async function findMine(id, commerceId) {
  const product = await Product.findOne({ _id: id, commerce: commerceId }).populate('category', 'name');
  if (!product) throw new AppError(404, 'Product not found');
  return product;
}

// La categoría debe pertenecer al comercio autenticado
async function ensureMyCategory(categoryId, commerceId) {
  const exists = await Category.exists({ _id: categoryId, commerce: commerceId });
  if (!exists) throw new AppError(400, 'categoryId does not belong to your commerce');
}

// GET /api/products
exports.list = async (req, res) => {
  const commerce = await getMyCommerce(req.user.id);
  const p = getPagination(req.query, ['name', 'price', 'createdAt']);
  const filter = { commerce: commerce._id };

  const rx = searchRegex(req.query.search);
  if (rx) filter.$or = [{ name: rx }, { description: rx }];
  if (req.query.categoryId) filter.category = req.query.categoryId;
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
  if (req.query.minPrice || req.query.maxPrice) {
    filter.price = {};
    if (req.query.minPrice) filter.price.$gte = Number(req.query.minPrice);
    if (req.query.maxPrice) filter.price.$lte = Number(req.query.maxPrice);
  }

  const [data, total] = await Promise.all([
    Product.find(filter).populate('category', 'name').sort(p.sort).skip(p.skip).limit(p.pageSize),
    Product.countDocuments(filter),
  ]);
  res.json(paged(data, total, p));
};

// GET /api/products/:id
exports.getById = async (req, res) => {
  const commerce = await getMyCommerce(req.user.id);
  res.json(await findMine(req.params.id, commerce._id));
};

// POST /api/products
exports.create = async (req, res) => {
  const commerce = await getMyCommerce(req.user.id);
  await ensureMyCategory(req.body.categoryId, commerce._id);

  const product = await Product.create({
    commerce: commerce._id,
    category: req.body.categoryId,
    name: req.body.name,
    description: req.body.description,
    price: Number(req.body.price),
    image: filePath('products', req.file),
  });
  res.status(201).json(await product.populate('category', 'name'));
};

// PUT /api/products/:id
exports.update = async (req, res) => {
  const commerce = await getMyCommerce(req.user.id);
  const product = await findMine(req.params.id, commerce._id);
  await ensureMyCategory(req.body.categoryId, commerce._id);

  product.name = req.body.name;
  product.description = req.body.description;
  product.price = Number(req.body.price);
  product.category = req.body.categoryId;
  if (req.body.isActive !== undefined) product.isActive = req.body.isActive === 'true';
  if (req.file) {
    deleteFile(product.image);
    product.image = filePath('products', req.file);
  }
  await product.save();
  res.json(await product.populate('category', 'name'));
};

// DELETE /api/products/:id
exports.remove = async (req, res) => {
  const commerce = await getMyCommerce(req.user.id);
  const product = await findMine(req.params.id, commerce._id);
  deleteFile(product.image);
  await product.deleteOne();
  res.status(204).end();
};