const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Role = require('../models/Role');
const Commerce = require('../models/Commerce');
const Product = require('../models/Product');
const Order = require('../models/Order');
const AppError = require('../utils/AppError');
const { getPagination, paged, searchRegex } = require('../utils/pagination');
const { ROLES } = Role;

const USER_SORT = ['firstName', 'lastName', 'userName', 'email', 'isActive', 'createdAt'];

// Inicio del día en República Dominicana (UTC-4)
function startOfToday() {
  const offset = 4 * 60 * 60 * 1000;
  const local = new Date(Date.now() - offset);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() + offset);
}

async function roleId(name) {
  const role = await Role.findOne({ name });
  return role._id;
}

// Cuenta pedidos agrupando por un campo (client, delivery o commerce)
async function countOrdersBy(field, ids, extraMatch = {}) {
  const rows = await Order.aggregate([
    { $match: { [field]: { $in: ids }, ...extraMatch } },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [r._id.toString(), r.count]));
}

// Filtro común para listados de usuarios
async function userFilter(req, roleName) {
  const filter = { role: await roleId(roleName) };
  const rx = searchRegex(req.query.search);
  if (rx) filter.$or = [{ firstName: rx }, { lastName: rx }, { userName: rx }, { email: rx }, { phone: rx }];
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
  return filter;
}

async function findUsers(filter, p) {
  return Promise.all([
    User.find(filter).sort(p.sort).skip(p.skip).limit(p.pageSize),
    User.countDocuments(filter),
  ]);
}

const basicUser = (u) => ({
  id: u.id,
  firstName: u.firstName,
  lastName: u.lastName,
  userName: u.userName,
  email: u.email,
  phone: u.phone,
  profileImage: u.profileImage,
  isActive: u.isActive,
  createdAt: u.createdAt,
});

async function ensureUnique(userName, email, excludeId) {
  const u = userName.trim().toLowerCase();
  const e = email.trim().toLowerCase();
  const exists = await User.findOne({ $or: [{ userName: u }, { email: e }], _id: { $ne: excludeId } });
  if (exists) throw new AppError(409, `${exists.userName === u ? 'userName' : 'email'} already exists`);
}

// GET /api/admin/dashboard
exports.dashboard = async (req, res) => {
  const [clientRole, deliveryRole] = await Promise.all([roleId(ROLES.CLIENT), roleId(ROLES.DELIVERY)]);

  const [ordersTotal, ordersToday, comActive, comInactive, cliActive, cliInactive, delActive, delInactive, products] =
    await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ createdAt: { $gte: startOfToday() } }),
      Commerce.countDocuments({ isActive: true }),
      Commerce.countDocuments({ isActive: false }),
      User.countDocuments({ role: clientRole, isActive: true }),
      User.countDocuments({ role: clientRole, isActive: false }),
      User.countDocuments({ role: deliveryRole, isActive: true }),
      User.countDocuments({ role: deliveryRole, isActive: false }),
      Product.countDocuments(),
    ]);

  res.json({
    orders: { total: ordersTotal, today: ordersToday },
    commerces: { active: comActive, inactive: comInactive },
    clients: { active: cliActive, inactive: cliInactive },
    deliveries: { active: delActive, inactive: delInactive },
    products: { total: products },
  });
};

// GET /api/admin/users/clients
exports.listClients = async (req, res) => {
  const p = getPagination(req.query, USER_SORT);
  const [users, total] = await findUsers(await userFilter(req, ROLES.CLIENT), p);
  const counts = await countOrdersBy('client', users.map((u) => u._id));
  const data = users.map((u) => ({ ...basicUser(u), ordersCount: counts.get(u.id) || 0 }));
  res.json(paged(data, total, p));
};

// GET /api/admin/users/deliveries
exports.listDeliveries = async (req, res) => {
  const p = getPagination(req.query, USER_SORT);
  const filter = await userFilter(req, ROLES.DELIVERY);
  if (req.query.isAvailable !== undefined) filter.isAvailable = req.query.isAvailable === 'true';

  const [users, total] = await findUsers(filter, p);
  const counts = await countOrdersBy('delivery', users.map((u) => u._id), { status: 'Completed' });
  const data = users.map((u) => ({
    ...basicUser(u),
    isAvailable: u.isAvailable,
    deliveredOrdersCount: counts.get(u.id) || 0,
  }));
  res.json(paged(data, total, p));
};

// GET /api/admin/users/commerces
exports.listCommerces = async (req, res) => {
  const p = getPagination(req.query, ['name', 'openingTime', 'closingTime', 'isActive', 'createdAt']);
  const filter = {};
  const rx = searchRegex(req.query.search);
  if (rx) filter.name = rx;
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
  if (req.query.commerceTypeId) filter.commerceType = req.query.commerceTypeId;

  const [commerces, total] = await Promise.all([
    Commerce.find(filter).populate('user').populate('commerceType', 'name').sort(p.sort).skip(p.skip).limit(p.pageSize),
    Commerce.countDocuments(filter),
  ]);
  const counts = await countOrdersBy('commerce', commerces.map((c) => c._id));
  const data = commerces.map((c) => ({
    id: c.user?.id,
    commerceId: c.id,
    name: c.name,
    logo: c.logo,
    commerceType: c.commerceType?.name,
    ordersCount: counts.get(c.id) || 0,
    phone: c.user?.phone,
    openingTime: c.openingTime,
    closingTime: c.closingTime,
    email: c.user?.email,
    isActive: c.isActive,
  }));
  res.json(paged(data, total, p));
};

// GET /api/admin/users/admins
exports.listAdmins = async (req, res) => {
  const p = getPagination(req.query, USER_SORT);
  const [users, total] = await findUsers(await userFilter(req, ROLES.ADMIN), p);
  const data = users.map((u) => {
    const isCurrentUser = u.id === req.user.id;
    return { ...basicUser(u), isDefault: u.isDefault, isCurrentUser, canEdit: !u.isDefault && !isCurrentUser };
  });
  res.json(paged(data, total, p));
};

// POST /api/admin/users/admins
exports.createAdmin = async (req, res) => {
  const { firstName, lastName, userName, email, phone, password } = req.body;
  await ensureUnique(userName, email);

  const admin = await User.create({
    firstName,
    lastName,
    userName,
    email,
    phone,
    password: await bcrypt.hash(password, 10),
    role: await roleId(ROLES.ADMIN),
    isActive: true,
  });
  res.status(201).json(basicUser(admin));
};

// PUT /api/admin/users/admins/:id
exports.updateAdmin = async (req, res) => {
  const admin = await User.findById(req.params.id).populate('role');
  if (!admin || admin.role.name !== ROLES.ADMIN) throw new AppError(404, 'Administrator not found');
  if (admin.isDefault) throw new AppError(403, 'The default admin cannot be modified');
  if (admin.id === req.user.id) throw new AppError(403, 'You cannot edit your own user');

  const { firstName, lastName, userName, email, phone, password } = req.body;
  await ensureUnique(userName, email, admin._id);

  Object.assign(admin, { firstName, lastName, userName, email, phone });
  if (password) admin.password = await bcrypt.hash(password, 10);
  await admin.save();

  res.json(basicUser(admin));
};

// PATCH /api/admin/users/:id/status
exports.updateStatus = async (req, res) => {
  const user = await User.findById(req.params.id).populate('role');
  if (!user) throw new AppError(404, 'User not found');
  if (user.id === req.user.id) throw new AppError(403, 'You cannot change your own status');
  if (user.isDefault) throw new AppError(403, 'The default admin cannot be modified');

  user.isActive = req.body.isActive === true || req.body.isActive === 'true';
  await user.save();
  if (user.role.name === ROLES.COMMERCE) {
    await Commerce.updateOne({ user: user._id }, { isActive: user.isActive });
  }

  res.json({ id: user.id, userName: user.userName, role: user.role.name, isActive: user.isActive });
};