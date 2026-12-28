// Usa un PostgreSQL en memoria (PGlite): no toca la base de datos de Neon.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { createApp } from './app.js';
import { createTables, openPool } from './db.js';
import { createMailer } from './mailer.js';

function openTestDb() {
  const db = new PGlite();
  return { query: (sql, params) => db.query(sql, params), end: () => db.close() };
}

const admin = { email: 'Admin@Test.com', password: 'clave-de-admin' };
const upstreamCalls = [];
let app;
let server;
let base;

const fakeFetch = async (url) => {
  upstreamCalls.push(url);
  if (url.includes('category=vacia')) return new Response('{}', { status: 404 });
  if (url.includes('/game?id=999')) return new Response('{}', { status: 404 });
  if (url.includes('category=caida')) throw new Error('sin red');
  if (url.includes('/game?id=')) {
    const id = Number(url.split('id=')[1]);
    return Response.json({ id, title: `Juego ${id}`, thumbnail: `https://img.test/${id}.jpg` });
  }
  return Response.json([{ id: 1, title: 'Juego' }]);
};

async function listen(target) {
  const httpServer = createServer((req, res) => target.handler(req, res));
  await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  return [httpServer, `http://127.0.0.1:${httpServer.address().port}/api`];
}

before(async () => {
  app = await createApp({ openDb: openTestDb, fetchGames: fakeFetch, admin, sendSupportEmail: null });
  [server, base] = await listen(app);
});

after(async () => {
  server.closeAllConnections();
  server.close();
  await app.close();
});

async function call(method, path, { body, token } = {}, origin = base) {
  const response = await fetch(origin + path, {
    method,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, data: text ? JSON.parse(text) : null };
}

async function newUser(name) {
  const body = { name, email: `${name}@mail.com`, password: 'clave-de-prueba' };
  return (await call('POST', '/auth/register', { body })).data.token;
}

test('registro, sesión y cierre de sesión', async () => {
  const body = { name: 'Ana Ñáñez 🎮', email: 'Ana@Mail.com', password: 'clave-de-prueba' };
  const created = await call('POST', '/auth/register', { body });
  assert.equal(created.status, 201);
  assert.deepEqual(created.data.user, { name: 'Ana Ñáñez 🎮', email: 'ana@mail.com', role: 'user' });

  assert.equal((await call('POST', '/auth/register', { body })).status, 409);

  const { token } = created.data;
  assert.equal((await call('GET', '/auth/me', { token })).data.user.name, 'Ana Ñáñez 🎮');
  assert.equal((await call('POST', '/auth/logout', { token })).status, 204);
  assert.equal((await call('GET', '/auth/me', { token })).status, 401);

  const login = await call('POST', '/auth/login', { body: { ...body, remember: true } });
  assert.equal(login.status, 200);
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

test('nadie puede registrarse como administrador', async () => {
  const body = { name: 'Eva', email: 'eva@mail.com', password: 'clave-de-prueba', role: 'admin' };
  assert.equal((await call('POST', '/auth/register', { body })).data.user.role, 'user');
});

test('bloquea tras demasiados intentos fallidos', async () => {
  const body = { email: 'nadie@mail.com', password: 'mal' };
  for (let i = 0; i < 10; i++) {
    assert.equal((await call('POST', '/auth/login', { body })).status, 401);
  }
  assert.equal((await call('POST', '/auth/login', { body })).status, 429);
});

test('favoritos: cada usuario ve solo los suyos', async () => {
  const one = await newUser('uno');
  const two = await newUser('dos');
  assert.equal((await call('GET', '/favorites')).status, 401);
  assert.equal((await call('POST', '/favorites?id=7', { token: one })).status, 201);
  assert.equal((await call('POST', '/favorites?id=7', { token: one })).status, 201);
  assert.equal((await call('POST', '/favorites?id=999', { token: one })).status, 404);
  assert.deepEqual((await call('GET', '/favorites', { token: one })).data, [
    { id: 7, title: 'Juego 7', thumbnail: 'https://img.test/7.jpg' },
  ]);

  assert.deepEqual((await call('GET', '/favorites', { token: two })).data, []);
  assert.equal((await call('DELETE', '/favorites?id=7', { token: two })).status, 204);
  assert.equal((await call('GET', '/favorites', { token: one })).data.length, 1);
  assert.equal((await call('DELETE', '/favorites?id=7', { token: one })).status, 204);
  assert.deepEqual((await call('GET', '/favorites', { token: one })).data, []);
});

test('ayuda: se guarda el mensaje y solo el administrador lo gestiona', async () => {
  const token = await newUser('tres');
  const body = { name: 'Ana', email: 'ana@mail.com', message: 'No puedo entrar en mi cuenta' };
  assert.equal((await call('POST', '/support', { body })).status, 201);
  assert.equal((await call('POST', '/support', { body, token })).status, 201);
  assert.equal((await call('POST', '/support', { body: { ...body, message: 'hola' } })).status, 400);

  assert.equal((await call('GET', '/admin/messages')).status, 401);
  assert.equal((await call('GET', '/admin/messages', { token })).status, 403);

  const adminToken = (await call('POST', '/auth/login', { body: admin })).data.token;
  const { data } = await call('GET', '/admin/messages', { token: adminToken });
  assert.equal(data.length, 2);
  assert.equal(data[0].status, 'pendiente');

  const path = `/admin/messages?id=${data[0].id}`;
  const resolved = { status: 'resuelto' };
  assert.equal((await call('PATCH', path, { token, body: resolved })).status, 403);
  assert.equal((await call('PATCH', path, { token: adminToken, body: { status: 'otro' } })).status, 400);
  assert.equal((await call('PATCH', path, { token: adminToken, body: resolved })).status, 204);
  const updated = (await call('GET', '/admin/messages', { token: adminToken })).data;
  assert.equal(updated.at(-1).id, data[0].id);
  assert.equal(updated.at(-1).status, 'resuelto');
});

test('ayuda: conversación entre el usuario y el administrador', async () => {
  const token = await newUser('cuatro');
  const other = await newUser('cinco');
  const adminToken = (await call('POST', '/auth/login', { body: admin })).data.token;
  const body = { name: 'Cuatro', email: 'cuatro@mail.com', message: 'El juego no carga bien', topic: 'juego' };
  assert.equal((await call('POST', '/support', { body: { ...body, topic: 'raro' }, token })).status, 400);
  assert.equal((await call('POST', '/support', { body, token })).status, 201);
  assert.equal((await call('POST', '/support', { body: { ...body, topic: 'error' } })).status, 201);

  const [sinCuenta, mensaje] = (await call('GET', '/admin/messages', { token: adminToken })).data;
  assert.equal(sinCuenta.has_account, false);
  assert.equal(mensaje.has_account, true);
  assert.equal(mensaje.topic, 'juego');
  assert.deepEqual(mensaje.replies, []);

  const reply = { body: '¿Qué navegador usas?' };
  const adminPath = `/admin/replies?id=${mensaje.id}`;
  const userPath = `/support/replies?id=${mensaje.id}`;
  assert.equal((await call('POST', adminPath, { token, body: reply })).status, 403);
  assert.equal((await call('POST', adminPath, { token: adminToken, body: { body: ' ' } })).status, 400);
  assert.equal((await call('POST', `/admin/replies?id=${sinCuenta.id}`, { token: adminToken, body: reply })).status, 404);
  const sent = await call('POST', adminPath, { token: adminToken, body: reply });
  assert.equal(sent.status, 201);
  assert.equal(sent.data.from_admin, true);

  const mine = async (who) => (await call('GET', '/support', { token: who })).data;
  assert.equal((await mine(token))[0].status, 'respondido');
  assert.equal((await call('GET', '/support')).status, 401);
  assert.deepEqual(await mine(other), []);
  assert.equal((await call('POST', userPath, { token: other, body: reply })).status, 404);

  assert.equal((await call('POST', userPath, { token, body: { body: 'Chrome' } })).status, 201);
  const [updated] = await mine(token);
  assert.equal(updated.status, 'pendiente');
  assert.deepEqual(updated.replies.map((r) => [r.from_admin, r.body]), [
    [true, '¿Qué navegador usas?'],
    [false, 'Chrome'],
  ]);

  const path = `/admin/messages?id=${mensaje.id}`;
  assert.equal((await call('PATCH', path, { token: adminToken, body: { status: 'en_proceso' } })).status, 204);
  assert.equal((await call('DELETE', path, { token })).status, 403);
  assert.equal((await call('DELETE', path, { token: adminToken })).status, 204);
  assert.deepEqual(await mine(token), []);
});

test('ayuda: avisa por correo, y si Gmail falla el mensaje se guarda igual', async () => {
  const env = {
    GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'secreto',
    GOOGLE_REFRESH_TOKEN: 'refresco', SUPPORT_EMAIL_TO: 'yo@mail.com',
  };
  assert.equal(createMailer({ ...env, GOOGLE_REFRESH_TOKEN: '' }), null);

  const calls = [];
  let gmailWorks = true;
  const fakeGoogle = async (url, options) => {
    calls.push({ url, ...options });
    if (!gmailWorks) return Response.json({ error: 'invalid_grant' }, { status: 400 });
    return Response.json({ access_token: 'acceso' });
  };
  const mailApp = await createApp({
    openDb: openTestDb, fetchGames: fakeFetch, admin, sendSupportEmail: createMailer(env, fakeGoogle),
  });
  const [mailServer, origin] = await listen(mailApp);
  const name = 'Ana Ñáñez 🎮 con un nombre largo';
  const body = { name, email: 'ana@mail.com', message: 'No puedo entrar. ¿Qué hago? '.repeat(10).trim(), topic: 'cuenta' };
  assert.equal((await call('POST', '/support', { body }, origin)).status, 201);

  assert.equal(calls[0].body.get('refresh_token'), 'refresco');
  assert.equal(calls[1].headers.Authorization, 'Bearer acceso');
  const mail = Buffer.from(JSON.parse(calls[1].body).raw, 'base64url').toString('utf8');
  const [head, content] = mail.split('\r\n\r\n');
  assert.match(head, /^To: yo@mail\.com\r\n/);
  assert.match(head, /\r\nReply-To: ana@mail\.com$/);
  const subject = [...head.matchAll(/=\?UTF-8\?B\?(.+?)\?=/g)].map((m) => Buffer.from(m[1], 'base64').toString('utf8'));
  assert.equal(subject.join(''), `Free To Game - Problema con mi cuenta: mensaje de ${name}`);
  assert.ok(Buffer.from(content, 'base64').toString('utf8').includes(body.message));

  gmailWorks = false;
  assert.equal((await call('POST', '/support', { body }, origin)).status, 201);
  const { token } = (await call('POST', '/auth/login', { body: admin }, origin)).data;
  assert.equal((await call('GET', '/admin/messages', { token }, origin)).data.length, 2);

  mailServer.closeAllConnections();
  mailServer.close();
  await mailApp.close();
});

test('actualiza la tabla de mensajes antigua sin perder datos', async () => {
  const db = openTestDb();
  await db.query('CREATE TABLE users (id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY)');
  await db.query(`CREATE TABLE support_messages (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY, message TEXT,
    status TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'resuelto')))`);
  await db.query("INSERT INTO support_messages (message) VALUES ('antiguo')");
  await createTables(db);
  await createTables(db);
  await db.query("UPDATE support_messages SET status = 'en_proceso'");
  const { rows } = await db.query('SELECT message, topic, status FROM support_messages');
  assert.deepEqual(rows, [{ message: 'antiguo', topic: 'otro', status: 'en_proceso' }]);
  await db.end();
});

test('juegos: reenvía filtros, usa caché y trata los errores', async () => {
  const path = '/games?platform=pc&sort-by=popularity&otro=x';
  upstreamCalls.length = 0;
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

test('sin base de datos avisa, y los juegos siguen funcionando', async () => {
  const openDb = () => openPool('postgresql://nadie:x@127.0.0.1:1/nada');
  const offline = await createApp({ openDb, fetchGames: fakeFetch, admin });
  const [offlineServer, origin] = await listen(offline);
  assert.equal((await call('POST', '/auth/login', { body: admin }, origin)).status, 503);
  assert.equal((await call('GET', '/games', {}, origin)).status, 200);
  offlineServer.closeAllConnections();
  offlineServer.close();
  await offline.close();
});
