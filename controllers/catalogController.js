const CommerceType = require('../models/CommerceType');
const Commerce = require('../models/Commerce');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Favorite = require('../models/Favorite');
const AppError = require('../utils/AppError');
const { getPagination, paged, searchRegex } = require('../utils/pagination');

// Devuelve un Set con los ids de comercios favoritos del cliente
async function favoriteIds(clientId, commerceIds) {
  const ids = await Favorite.find({ client: clientId, commerce: { $in: commerceIds } }).distinct('commerce');
  return new Set(ids.map((id) => id.toString()));
}

const commerceSummary = (c, favorites) => ({
  id: c.id,
  name: c.name,
  description: c.description,
  logo: c.logo,
  openingTime: c.openingTime,
  closingTime: c.closingTime,
  commerceType: c.commerceType ? { id: c.commerceType.id, name: c.commerceType.name } : null,
  isFavorite: favorites.has(c.id),
});

// GET /api/commerce-types  (tipos activos para el home del cliente)
exports.listCommerceTypes = async (req, res) => {
  const p = getPagination(req.query, ['name', 'createdAt'], 'name');
  const filter = { isActive: true };
  const rx = searchRegex(req.query.search);
  if (rx) filter.name = rx;

  const [items, total] = await Promise.all([
    CommerceType.find(filter).sort(p.sort).skip(p.skip).limit(p.pageSize),
    CommerceType.countDocuments(filter),
  ]);
  const data = items.map((t) => ({ id: t.id, name: t.name, icon: t.icon, description: t.description }));
  res.json(paged(data, total, p));
};

// GET /api/commerce  (comercios activos, filtrables por tipo y nombre)
exports.listCommerces = async (req, res) => {
  const p = getPagination(req.query, ['name', 'createdAt'], 'name');
  const filter = { isActive: true };
  if (req.query.commerceTypeId) filter.commerceType = req.query.commerceTypeId;
  const rx = searchRegex(req.query.search);
  if (rx) filter.name = rx;

  const [items, total] = await Promise.all([
    Commerce.find(filter).populate('commerceType', 'name').sort(p.sort).skip(p.skip).limit(p.pageSize),
    Commerce.countDocuments(filter),
  ]);
  const favorites = await favoriteIds(req.user.id, items.map((c) => c._id));
  res.json(paged(items.map((c) => commerceSummary(c, favorites)), total, p));
};

// GET /api/commerce/:commerceId/catalog  (productos activos agrupados por categoría)
exports.getCatalog = async (req, res) => {
  const commerce = await Commerce.findOne({ _id: req.params.commerceId, isActive: true }).populate('commerceType', 'name');
  if (!commerce) throw new AppError(404, 'Commerce not found');

  const [categories, products, favorites] = await Promise.all([
    Category.find({ commerce: commerce._id }).sort({ name: 1 }),
    Product.find({ commerce: commerce._id, isActive: true }).sort({ name: 1 }),
    favoriteIds(req.user.id, [commerce._id]),
  ]);

  const grouped = categories
    .map((cat) => ({
      id: cat.id,
      name: cat.name,
      description: cat.description,
      products: products
        .filter((p) => p.category.toString() === cat.id)
        .map((p) => ({ id: p.id, name: p.name, description: p.description, price: p.price, image: p.image })),
    }))
    .filter((cat) => cat.products.length > 0);

  res.json({ commerce: commerceSummary(commerce, favorites), categories: grouped });
};