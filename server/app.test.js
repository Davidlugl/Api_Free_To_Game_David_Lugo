import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { createApp } from './app.js';

let app;
let server;
let base;
const upstreamCalls = [];

const fakeFetch = async (url) => {
  upstreamCalls.push(url);
  if (url.includes('category=vacia')) return new Response('{}', { status: 404 });
  if (url.includes('/game?id=999')) return new Response('{}', { status: 404 });
  if (url.includes('category=caida')) throw new Error('sin red');
  return Response.json([{ id: 1, title: 'Juego' }]);
};

before(async () => {
  app = await createApp({ dbPath: ':memory:', fetchGames: fakeFetch, seedDemoUser: true });
  server = createServer((req, res) => app.handler(req, res));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(() => {
  server.closeAllConnections();
  server.close();
  app.close();
});

async function call(method, path, { body, token } = {}) {
  const response = await fetch(base + path, {
    method,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, data: text ? JSON.parse(text) : null };
}

test('registro, sesión y cierre de sesión', async () => {
  const body = { name: 'Ana', email: 'Ana@Mail.com', password: 'clave-de-prueba' };
  const created = await call('POST', '/auth/register', { body });
  assert.equal(created.status, 201);
  assert.deepEqual(created.data.user, { name: 'Ana', email: 'ana@mail.com' });

  assert.equal((await call('POST', '/auth/register', { body })).status, 409);

  const { token } = created.data;
  assert.equal((await call('GET', '/auth/me', { token })).data.user.name, 'Ana');
  assert.equal((await call('POST', '/auth/logout', { token })).status, 204);
  assert.equal((await call('GET', '/auth/me', { token })).status, 401);

  const login = await call('POST', '/auth/login', { body: { ...body, remember: true } });
  assert.equal(login.status, 200);
});

test('la cuenta de prueba sigue funcionando', async () => {
  const body = { email: 'admin@mail.com', password: '123456' };
  assert.equal((await call('POST', '/auth/login', { body })).status, 200);
});

test('rechaza tokens falsos y datos no válidos', async () => {
  assert.equal((await call('GET', '/auth/me')).status, 401);
  assert.equal((await call('GET', '/auth/me', { token: 'token_dummy_jwt' })).status, 401);
  assert.equal((await call('POST', '/auth/register', { body: 'no-json' })).status, 400);
  assert.equal((await call('POST', '/auth/register', { body: 'null' })).status, 400);
  const short = { name: 'Leo', email: 'leo@mail.com', password: 'corta' };
  assert.equal((await call('POST', '/auth/register', { body: short })).status, 400);
  const badEmail = { name: 'Leo', email: 'leo', password: 'clave-de-prueba' };
  assert.equal((await call('POST', '/auth/register', { body: badEmail })).status, 400);
  assert.equal((await call('GET', '/no-existe')).status, 404);
});

test('bloquea tras demasiados intentos fallidos', async () => {
  const body = { email: 'nadie@mail.com', password: 'mal' };
  for (let i = 0; i < 10; i++) {
    assert.equal((await call('POST', '/auth/login', { body })).status, 401);
  }
  assert.equal((await call('POST', '/auth/login', { body })).status, 429);
});

test('guarda mensajes de ayuda', async () => {
  const body = { name: 'Ana', email: 'ana@mail.com', message: 'No puedo entrar en mi cuenta' };
  assert.equal((await call('POST', '/support', { body })).status, 201);
  assert.equal((await call('POST', '/support', { body: { ...body, message: 'hola' } })).status, 400);
});

test('juegos: reenvía filtros, usa caché y trata los errores', async () => {
  const path = '/games?platform=pc&sort-by=popularity&otro=x';
  assert.equal((await call('GET', path)).data[0].title, 'Juego');
  await call('GET', path);
  assert.deepEqual(upstreamCalls, [
    'https://www.freetogame.com/api/games?platform=pc&sort-by=popularity',
  ]);
  assert.deepEqual((await call('GET', '/games?category=vacia')).data, []);
  assert.equal((await call('GET', '/games?category=caida')).status, 502);
  assert.equal((await call('GET', '/game?id=999')).status, 404);
  assert.equal((await call('GET', '/game?id=abc')).status, 400);
});
