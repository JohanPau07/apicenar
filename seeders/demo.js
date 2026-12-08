const path = require('path');
const env = process.env.NODE_ENV || 'development';
require('dotenv').config({ path: path.join(__dirname, '..', `.env.${env}`), quiet: true });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const seedDefaults = require('./defaults');
const Role = require('../models/Role');
const User = require('../models/User');
const CommerceType = require('../models/CommerceType');
const Commerce = require('../models/Commerce');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Address = require('../models/Address');
const Order = require('../models/Order');
const Favorite = require('../models/Favorite');
const Configuration = require('../models/Configuration');

const PASSWORD = 'Demo123!';
const img = (text, size = '400x300') => `https://placehold.co/${size}/png?text=${encodeURIComponent(text)}`;
const mail = (alias) => `johanclasse00+${alias}@gmail.com`;

const TYPES = [
  { name: 'Restaurantes', description: 'Comida de todo tipo' },
  { name: 'Pizzerías', description: 'Pizzas y más' },
  { name: 'Cafeterías', description: 'Café, postres y desayunos' },
];

const COMMERCES = [
  { user: 'pizzeria', name: 'Pizzertia', type: 'Pizzerías', open: '10:00', close: '23:00', phone: '8095550001',
    categories: [
      { name: 'Pizzas', description: 'Pizzas artesanales', products: [['Pizza hawaiana', 'Jamón y piña', 500], ['Pizza suprema', 'Carnes y vegetales', 650]] },
      { name: 'Bebidas', description: 'Bebidas frías', products: [['Refresco', 'Lata 355 ml', 80], ['Jugo natural', 'Chinola o limón', 150]] },
    ] },
  { user: 'burger', name: 'Burger House', type: 'Restaurantes', open: '11:00', close: '22:00', phone: '8095550002',
    categories: [
      { name: 'Hamburguesas', description: 'Hamburguesas a la parrilla', products: [['Hamburguesa clásica', 'Carne, queso y vegetales', 350], ['Hamburguesa doble', 'Doble carne y doble queso', 480]] },
      { name: 'Acompañantes', description: 'Para compartir', products: [['Papas fritas', 'Porción mediana', 150], ['Aros de cebolla', 'Porción mediana', 170]] },
    ] },
  { user: 'sushi', name: 'Sushi Zen', type: 'Restaurantes', open: '12:00', close: '22:00', phone: '8095550003',
    categories: [
      { name: 'Rolls', description: 'Rolls de la casa', products: [['California roll', '8 piezas', 420], ['Tempura roll', '8 piezas', 460]] },
      { name: 'Entradas', description: 'Para empezar', products: [['Gyozas', '6 piezas', 300], ['Sopa miso', 'Tradicional', 200]] },
    ] },
  { user: 'cafe', name: 'Café Central', type: 'Cafeterías', open: '07:00', close: '20:00', phone: '8095550004',
    categories: [
      { name: 'Cafés', description: 'Café dominicano', products: [['Café americano', 'Taza 12 oz', 120], ['Cappuccino', 'Taza 12 oz', 180]] },
      { name: 'Postres', description: 'Dulces de la casa', products: [['Cheesecake', 'Porción', 250], ['Brownie', 'Con nueces', 150]] },
    ] },
];

const DELIVERIES = [
  { userName: 'delivery1', firstName: 'Carlos', lastName: 'Ramírez', phone: '8094475143', cedula: '40200000001' },
  { userName: 'delivery2', firstName: 'Luis', lastName: 'Martínez', phone: '8094475144', cedula: '40200000002' },
];

const CLIENTS = [
  { userName: 'cliente1', firstName: 'Ana', lastName: 'Pérez', phone: '8297770001', cedula: '40200000003',
    addresses: [
      { name: 'Casa', street: 'Calle 27 #10', sector: 'Mirador Norte', city: 'Santo Domingo', reference: 'Frente al parque' },
      { name: 'Trabajo', street: 'Av. Winston Churchill #50', sector: 'Piantini', city: 'Santo Domingo', reference: 'Torre azul, piso 3' },
    ] },
  { userName: 'cliente2', firstName: 'Pedro', lastName: 'Gómez', phone: '8297770002', cedula: '40200000004',
    addresses: [
      { name: 'Casa', street: 'Calle Duarte #5', sector: 'Los Prados', city: 'Santo Domingo', reference: 'Casa blanca de dos niveles' },
      { name: 'Universidad', street: 'Av. Las Américas km 27', sector: 'La Caleta', city: 'Boca Chica', reference: 'ITLA, entrada principal' },
    ] },
];

// Pedidos: [cliente, comercio, productos, dirección, estado, delivery]
const ORDERS = [
  ['cliente1', 'pizzeria', ['Pizza hawaiana', 'Refresco'], 0, 'Completed', 'delivery1'],
  ['cliente1', 'burger', ['Hamburguesa doble', 'Papas fritas'], 1, 'InProgress', 'delivery1'],
  ['cliente1', 'cafe', ['Cappuccino', 'Cheesecake'], 0, 'Pending', null],
  ['cliente2', 'sushi', ['California roll', 'Gyozas'], 0, 'Completed', 'delivery2'],
  ['cliente2', 'pizzeria', ['Pizza suprema', 'Jugo natural'], 1, 'Pending', null],
  ['cliente2', 'burger', ['Hamburguesa clásica', 'Aros de cebolla'], 0, 'Pending', null],
];

// El modelo Address/Order es distinto en ApiCenar (label, street...) y AppCenar (name, description)
const isApi = Boolean(Address.schema.path('label'));
const toAddress = (a) => (isApi ? { label: a.name, street: a.street, sector: a.sector, city: a.city, reference: a.reference } : { name: a.name, description: `${a.street}, ${a.sector}, ${a.city}. ${a.reference}` });

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log(`✅ Conectado: ${mongoose.connection.name}`);
  await seedDefaults();
  if (await User.exists({ userName: 'cliente1' })) { console.log('⚠️ Los datos de prueba ya existen. No se hizo nada.'); return; }

  const roles = Object.fromEntries((await Role.find()).map((r) => [r.name, r._id]));
  const hash = await bcrypt.hash(PASSWORD, 10);
  const itbisConfig = await Configuration.findOne({ key: 'ITBIS' });
  const itbis = Number(itbisConfig ? itbisConfig.value : 18);

  const types = {};
  for (const t of TYPES) types[t.name] = (await CommerceType.findOne({ name: t.name })) || (await CommerceType.create({ ...t, icon: img(t.name, '200x200') }));

  const commerces = {}; const products = {};
  for (const c of COMMERCES) {
    const user = await User.create({ firstName: c.name, userName: c.user, email: mail(c.user), phone: c.phone, password: hash, role: roles.Commerce, isActive: true });
    const commerce = await Commerce.create({ user: user._id, name: c.name, description: `Bienvenido a ${c.name}`, openingTime: c.open, closingTime: c.close, commerceType: types[c.type]._id, logo: img(c.name, '200x200'), isActive: true });
    commerces[c.user] = commerce; products[c.user] = {};
    for (const cat of c.categories) {
      const category = await Category.create({ commerce: commerce._id, name: cat.name, description: cat.description });
      for (const [name, description, price] of cat.products) products[c.user][name] = await Product.create({ commerce: commerce._id, category: category._id, name, description, price, image: img(name) });
    }
  }

  const deliveries = {};
  for (const d of DELIVERIES) deliveries[d.userName] = await User.create({ ...d, email: mail(d.userName), password: hash, profileImage: img(d.firstName, '200x200'), role: roles.Delivery, isActive: true, isAvailable: true });

  const clients = {}; const addresses = {};
  for (const c of CLIENTS) {
    const { addresses: list, ...data } = c;
    clients[c.userName] = await User.create({ ...data, email: mail(c.userName), password: hash, profileImage: img(c.firstName, '200x200'), role: roles.Client, isActive: true });
    addresses[c.userName] = [];
    for (const a of list) addresses[c.userName].push(await Address.create({ client: clients[c.userName]._id, ...toAddress(a) }));
  }

  for (const [client, commerce, names, addressIndex, status, delivery] of ORDERS) {
    const items = names.map((n) => { const p = products[commerce][n]; return { product: p._id, name: p.name, image: p.image, price: p.price, quantity: 1, lineTotal: p.price }; });
    const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
    const itbisAmount = Math.round(subtotal * itbis) / 100;
    const address = addresses[client][addressIndex];
    const { _id, client: _c, createdAt, updatedAt, __v, ...snapshot } = address.toObject();
    await Order.create({ client: clients[client]._id, commerce: commerces[commerce]._id, address: address._id, deliveryAddress: snapshot, items, subtotal, itbisPercentage: itbis, itbisAmount, total: subtotal + itbisAmount, status, delivery: delivery ? deliveries[delivery]._id : null, assignedAt: delivery ? new Date() : null, completedAt: status === 'Completed' ? new Date() : null });
    if (status === 'InProgress') await User.updateOne({ _id: deliveries[delivery]._id }, { isAvailable: false });
  }

  await Favorite.create([{ client: clients.cliente1._id, commerce: commerces.pizzeria._id }, { client: clients.cliente2._id, commerce: commerces.sushi._id }]);
  console.log(`🌱 Listo: 4 comercios, 2 deliveries, 2 clientes y 6 pedidos. Contraseña de todos: ${PASSWORD}`);
}

run().catch((err) => { console.error('❌ Error:', err.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());