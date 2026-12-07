const Configuration = require('../models/Configuration');
const AppError = require('../utils/AppError');
const { getPagination, paged, searchRegex } = require('../utils/pagination');

async function findOr404(key) {
  const config = await Configuration.findOne({ key: String(key).toUpperCase() });
  if (!config) throw new AppError(404, 'Configuration not found');
  return config;
}

// Valida el valor según el tipo de la configuración
function validateValue(config, value) {
  if (config.type === 'number') {
    const n = Number(value);
    if (!Number.isFinite(n)) throw new AppError(400, 'value must be a number');
    if (config.key === 'ITBIS' && (n < 0 || n > 100)) throw new AppError(400, 'ITBIS must be between 0 and 100');
  }
  if (config.type === 'boolean' && !['true', 'false'].includes(value)) {
    throw new AppError(400, 'value must be true or false');
  }
}

// GET /api/configurations
exports.list = async (req, res) => {
  const p = getPagination(req.query, ['key', 'createdAt'], 'key');
  const filter = {};
  const rx = searchRegex(req.query.search);
  if (rx) filter.$or = [{ key: rx }, { description: rx }];

  const [data, total] = await Promise.all([
    Configuration.find(filter).sort(p.sort).skip(p.skip).limit(p.pageSize),
    Configuration.countDocuments(filter),
  ]);
  res.json(paged(data, total, p));
};

// GET /api/configurations/:key
exports.getByKey = async (req, res) => {
  res.json(await findOr404(req.params.key));
};

// PUT /api/configurations/:key
exports.update = async (req, res) => {
  const config = await findOr404(req.params.key);
  const value = String(req.body.value).trim();
  validateValue(config, value);
  config.value = value;
  await config.save();
  res.json(config);
};