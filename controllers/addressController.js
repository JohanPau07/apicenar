const Address = require('../models/Address');
const AppError = require('../utils/AppError');
const { getPagination, paged, searchRegex } = require('../utils/pagination');

const FIELDS = ['label', 'street', 'sector', 'city', 'reference'];

// La dirección debe pertenecer al cliente autenticado
async function findMine(id, clientId) {
  const address = await Address.findOne({ _id: id, client: clientId });
  if (!address) throw new AppError(404, 'Address not found');
  return address;
}

const pick = (body) => Object.fromEntries(FIELDS.map((f) => [f, body[f]]));

// GET /api/addresses
exports.list = async (req, res) => {
  const p = getPagination(req.query, ['label', 'city', 'sector', 'createdAt']);
  const filter = { client: req.user.id };
  const rx = searchRegex(req.query.search);
  if (rx) filter.$or = FIELDS.map((f) => ({ [f]: rx }));
  const cityRx = searchRegex(req.query.city);
  if (cityRx) filter.city = cityRx;

  const [data, total] = await Promise.all([
    Address.find(filter).sort(p.sort).skip(p.skip).limit(p.pageSize),
    Address.countDocuments(filter),
  ]);
  res.json(paged(data, total, p));
};

// GET /api/addresses/:id
exports.getById = async (req, res) => {
  res.json(await findMine(req.params.id, req.user.id));
};

// POST /api/addresses
exports.create = async (req, res) => {
  const address = await Address.create({ client: req.user.id, ...pick(req.body) });
  res.status(201).json(address);
};

// PUT /api/addresses/:id
exports.update = async (req, res) => {
  const address = await findMine(req.params.id, req.user.id);
  Object.assign(address, pick(req.body));
  await address.save();
  res.json(address);
};

// DELETE /api/addresses/:id
exports.remove = async (req, res) => {
  const address = await findMine(req.params.id, req.user.id);
  await address.deleteOne();
  res.status(204).end();
};