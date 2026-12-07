const path = require('path');
const env = process.env.NODE_ENV || 'development';
require('dotenv').config({ path: path.join(__dirname, `.env.${env}`), quiet: true });

const express = require('express');
const connectDB = require('./config/db');
const seedDefaults = require('./seeders/defaults');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

app.get('/', (req, res) => res.json({ message: 'ApiCenar funcionando', env }));
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { swaggerOptions: { persistAuthorization: true } }));
app.use('/api', require('./routes'));

const { notFound, errorHandler } = require('./middlewares/errorHandler');
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
connectDB().then(async () => {
  await seedDefaults();
  app.listen(PORT, () => console.log(`🚀 http://localhost:${PORT} [${env}]`));
});