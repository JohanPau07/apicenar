const bcrypt = require('bcryptjs');
const Role = require('../models/Role');
const User = require('../models/User');
const Configuration = require('../models/Configuration');
const { ROLES } = Role;

async function seedDefaults() {
  for (const name of Object.values(ROLES)) {
    await Role.updateOne({ name }, { $setOnInsert: { name } }, { upsert: true });
  }

  const adminRole = await Role.findOne({ name: ROLES.ADMIN });
  const adminExists = await User.exists({ isDefault: true });
  if (!adminExists) {
    await User.create({
      firstName: 'Admin',
      lastName: 'Default',
      userName: 'admin',
      email: 'admin@apicenar.com',
      password: await bcrypt.hash('Admin123!', 10),
      phone: '8090000000',
      role: adminRole._id,
      isActive: true,
      isDefault: true,
    });
    console.log('👤 Admin por defecto creado');
  }

  await Configuration.updateOne(
    { key: 'ITBIS' },
    { $setOnInsert: { key: 'ITBIS', value: '18', type: 'number', description: 'Porcentaje de ITBIS' } },
    { upsert: true }
  );
}

module.exports = seedDefaults;