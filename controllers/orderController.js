const Order = require('../models/Order');
const Address = require('../models/Address');
const Product = require('../models/Product');
const Commerce = require('../models/Commerce');
const Configuration = require('../models/Configuration');
const User = require('../models/User');
const Role = require('../models/Role');
const AppError = require('../utils/AppError');
const getMyCommerce = require('../utils/currentCommerce');
const { getPagination, paged } = require('../utils/pagination');
const { ORDER_STATUS } = Order;

const round2 = (n) => Math.round(n * 100) / 100;
const POPULATE = [
  { path: 'commerce', select: 'name logo' },
  { path: 'client', select: 'firstName lastName phone' },
  { path: 'delivery', select: 'firstName lastName phone' },
];

async function getItbis() {
  const config = await Configuration.findOne({ key: 'ITBIS' });
  return config ? Number(config.value) : 18;
}

const person = (u) => (u ? { id: u.id, firstName: u.firstName, lastName: u.lastName, phone: u.phone } : null);

function listView(o) {
  return {
    id: o.id,
    status: o.status,
    commerce: o.commerce ? { id: o.commerce.id, name: o.commerce.name, logo: o.commerce.logo } : null,
    total: o.total,
    productsCount: o.items.reduce((sum, i) => sum + i.quantity, 0),
    createdAt: o.createdAt,
  };
}

function detailView(o, { showAddress = true } = {}) {
  return {
    ...listView(o),
    client: person(o.client),
    delivery: person(o.delivery),
    items: o.items.map((i) => ({
      productId: i.product.toString(),
      name: i.name,
      image: i.image,
      price: i.price,
      quantity: i.quantity,
      lineTotal: i.lineTotal,
    })),
    subtotal: o.subtotal,
    itbisPercentage: o.itbisPercentage,
    itbisAmount: o.itbisAmount,
    deliveryAddress: showAddress ? o.deliveryAddress : null,
    assignedAt: o.assignedAt,
    completedAt: o.completedAt,
  };
}

// Listado paginado común (filtro por status y ordenamiento)
async function listOrders(req, res, baseFilter) {
  const p = getPagination(req.query, ['createdAt', 'total', 'status']);
  const filter = { ...baseFilter };
  if (req.query.status) filter.status = req.query.status;

  const [orders, total] = await Promise.all([
    Order.find(filter).populate(POPULATE).sort(p.sort).skip(p.skip).limit(p.pageSize),
    Order.countDocuments(filter),
  ]);
  res.json(paged(orders.map(listView), total, p));
}

async function findOrder(filter) {
  const order = await Order.findOne(filter).populate(POPULATE);
  if (!order) throw new AppError(404, 'Order not found');
  return order;
}

// ---------- Client ----------

// POST /api/orders
exports.create = async (req, res) => {
  const { addressId, items } = req.body;

  const address = await Address.findOne({ _id: addressId, client: req.user.id });
  if (!address) throw new AppError(404, 'Address not found');

  // Unir cantidades si el mismo producto viene repetido
  const quantities = new Map();
  items.forEach((i) => quantities.set(String(i.productId), (quantities.get(String(i.productId)) || 0) + Number(i.quantity)));

  const products = await Product.find({ _id: { $in: [...quantities.keys()] } });
  if (products.length !== quantities.size) throw new AppError(404, 'One or more products were not found');

  const commerceIds = new Set(products.map((p) => p.commerce.toString()));
  if (commerceIds.size > 1) throw new AppError(400, 'All products must belong to the same commerce');

  const unavailable = products.find((p) => !p.isActive);
  if (unavailable) throw new AppError(400, `Product "${unavailable.name}" is not available`);

  const commerce = await Commerce.findById([...commerceIds][0]);
  if (!commerce || !commerce.isActive) throw new AppError(400, 'Commerce is not available');

  const lines = products.map((p) => {
    const quantity = quantities.get(p.id);
    return { product: p._id, name: p.name, image: p.image, price: p.price, quantity, lineTotal: round2(p.price * quantity) };
  });
  const subtotal = round2(lines.reduce((sum, l) => sum + l.lineTotal, 0));
  const itbisPercentage = await getItbis();
  const itbisAmount = round2((subtotal * itbisPercentage) / 100);

  const order = await Order.create({
    client: req.user.id,
    commerce: commerce._id,
    address: address._id,
    deliveryAddress: {
      label: address.label,
      street: address.street,
      sector: address.sector,
      city: address.city,
      reference: address.reference,
    },
    items: lines,
    subtotal,
    itbisPercentage,
    itbisAmount,
    total: round2(subtotal + itbisAmount),
    status: ORDER_STATUS.PENDING,
  });

  res.status(201).json({
    id: order.id,
    status: order.status,
    commerceId: commerce.id,
    clientId: req.user.id,
    addressId: address.id,
    subtotal: order.subtotal,
    itbisPercentage: order.itbisPercentage,
    itbisAmount: order.itbisAmount,
    total: order.total,
    createdAt: order.createdAt,
  });
};

// GET /api/orders/my-orders
exports.myOrders = (req, res) => listOrders(req, res, { client: req.user.id });

// GET /api/orders/my-orders/:id
exports.myOrderDetail = async (req, res) => {
  const order = await findOrder({ _id: req.params.id, client: req.user.id });
  res.json(detailView(order));
};

// ---------- Commerce ----------

// GET /api/orders/commerce  (del más reciente al más antiguo por defecto)
exports.commerceOrders = async (req, res) => {
  const commerce = await getMyCommerce(req.user.id);
  return listOrders(req, res, { commerce: commerce._id });
};

// GET /api/orders/commerce/:id
exports.commerceOrderDetail = async (req, res) => {
  const commerce = await getMyCommerce(req.user.id);
  const order = await findOrder({ _id: req.params.id, commerce: commerce._id });
  res.json({ ...detailView(order), canAssignDelivery: order.status === ORDER_STATUS.PENDING });
};

// PATCH /api/orders/:id/assign-delivery
exports.assignDelivery = async (req, res) => {
  const commerce = await getMyCommerce(req.user.id);
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError(404, 'Order not found');
  if (!order.commerce.equals(commerce._id)) throw new AppError(403, 'Only the commerce that owns the order can assign a delivery');
  if (order.status !== ORDER_STATUS.PENDING) throw new AppError(400, 'Only Pending orders can be assigned');

  // Tomar el primer delivery activo y disponible (y marcarlo ocupado en la misma operación)
  const deliveryRole = await Role.findOne({ name: 'Delivery' });
  let delivery = null;
  for (;;) {
    const candidate = await User.findOneAndUpdate(
      { role: deliveryRole._id, isActive: true, isAvailable: true },
      { isAvailable: false },
      { sort: { createdAt: 1 }, returnDocument: 'after' }
    );
    if (!candidate) break;
    const busy = await Order.exists({ delivery: candidate._id, status: ORDER_STATUS.IN_PROGRESS });
    if (!busy) {
      delivery = candidate;
      break;
    }
  }
  if (!delivery) throw new AppError(409, 'No delivery available at this moment, try again later');

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: ORDER_STATUS.PENDING },
    { status: ORDER_STATUS.IN_PROGRESS, delivery: delivery._id, assignedAt: new Date() },
    { returnDocument: 'after' }
  ).populate(POPULATE);

  if (!updated) {
    await User.updateOne({ _id: delivery._id }, { isAvailable: true });
    throw new AppError(400, 'Order is no longer Pending');
  }
  res.json(detailView(updated));
};

// ---------- Delivery ----------

// GET /api/orders/delivery
exports.deliveryOrders = (req, res) => listOrders(req, res, { delivery: req.user.id });

// GET /api/orders/delivery/:id  (la dirección solo se muestra si está InProgress)
exports.deliveryOrderDetail = async (req, res) => {
  const order = await findOrder({ _id: req.params.id, delivery: req.user.id });
  res.json(detailView(order, { showAddress: order.status === ORDER_STATUS.IN_PROGRESS }));
};

// PATCH /api/orders/:id/complete
exports.complete = async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError(404, 'Order not found');
  if (!order.delivery || order.delivery.toString() !== req.user.id) {
    throw new AppError(403, 'Only the assigned delivery can complete this order');
  }
  if (order.status !== ORDER_STATUS.IN_PROGRESS) throw new AppError(400, 'Only InProgress orders can be completed');

  order.status = ORDER_STATUS.COMPLETED;
  order.completedAt = new Date();
  await order.save();
  await User.updateOne({ _id: req.user.id }, { isAvailable: true });

  await order.populate(POPULATE);
  res.json(detailView(order, { showAddress: false }));
};