// Arranca solo la API (npm run server). En desarrollo web no hace falta:
// `npm run dev` ya la incluye dentro de Vite.
import { createServer } from 'node:http';
import { createApp } from './app.js';

const port = Number(process.env.PORT) || 3001;
const { handler } = await createApp();

createServer((req, res) => handler(req, res)).listen(port, () => {
  console.log(`API lista en http://localhost:${port}/api`);
});
