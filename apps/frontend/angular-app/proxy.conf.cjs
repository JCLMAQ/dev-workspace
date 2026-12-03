require('dotenv/config');

const apiPort = process.env.API_PORT ?? process.env.PORT ?? '3300';
const target = `http://127.0.0.1:${apiPort}`;

module.exports = {
  '/api/**': { target },
  '/graphql': { target },
};
