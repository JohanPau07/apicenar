const Favorite = require('../models/Favorite');
const Commerce = require('../models/Commerce');
const AppError = require('../utils/AppError');
const { getPagination, paged, searchRegex } = require('../utils/pagination');

const favoriteView = (f) => ({
  id: f.id,
  createdAt: f.createdAt,
  commerce: {
    id: f.commerce.id,
    name: f.commerce.name,
    logo: f.commerce.logo,
    description: f.commerce.description,
    openingTime: f.commerce.openingTime,
    closingTime: f.commerce.closingTime,
    isActive: f.commerce.isActive,
  },
});

// GET /api/favorites
exports.list = async (req, res) => {
  const p = getPagination(req.query, ['createdAt']);
  const filter = { client: req.user.id };
  const rx = searchRegex(req.query.search);
  if (rx) filter.commerce = { $in: await Commerce.find({ name: rx }).distinct('_id') };

  const [items, total] = await Promise.all([
    Favorite.find(filter).populate('commerce').sort(p.sort).skip(p.skip).limit(p.pageSize),
    Favorite.countDocuments(filter),
  ]);
  const data = items.filter((f) => f.commerce).map(favoriteView);
  res.json(paged(data, total, p));
};

// POST /api/favorites
exports.add = async (req, res) => {
  const commerce = await Commerce.findById(req.body.commerceId);
  if (!commerce) throw new AppError(404, 'Commerce not found');
  if (!commerce.isActive) throw new AppError(400, 'Commerce is not active');

  const exists = await Favorite.exists({ client: req.user.id, commerce: commerce._id });
  if (exists) throw new AppError(409, 'Commerce is already in your favorites');

  const favorite = await Favorite.create({ client: req.user.id, commerce: commerce._id });
  await favorite.populate('commerce');
  res.status(201).json(favoriteView(favorite));
};

// DELETE /api/favorites/:commerceId
exports.remove = async (req, res) => {
  const result = await Favorite.deleteOne({ client: req.user.id, commerce: req.params.commerceId });
  if (result.deletedCount === 0) throw new AppError(404, 'Favorite not found');
  res.status(204).end();
};