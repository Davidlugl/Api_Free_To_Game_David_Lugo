// Función de Vercel: atiende todas las rutas /api/* con el mismo backend que en local.
import { createApp } from '../server/app.js';

const { handler } = await createApp();

export default function api(req, res) {
  // vercel.json envía aquí /api/* con la ruta original en el parámetro "__path".
  const url = new URL(req.url, 'http://localhost');
  const path = url.searchParams.get('__path');
  if (path) {
    url.searchParams.delete('__path');
    req.url = `/api/${path}${url.search}`;
  }
  return handler(req, res);
}
