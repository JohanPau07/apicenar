const path = require('path');
const swaggerJsdoc = require('swagger-jsdoc');

const docsPath = path.join(__dirname, '..', 'docs', '*.yaml').replace(/\\/g, '/');

module.exports = swaggerJsdoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'ApiCenar',
      version: '1.0.0',
      description: 'API RESTful para la plataforma de pedidos ApiCenar',
    },
  },
  apis: [docsPath],
});