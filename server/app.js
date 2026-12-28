import { createHash, randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { openDatabase } from './db.js';
import { hashPassword, verifyPassword } from './password.js';

const DEFAULT_DB_PATH = fileURLToPath(new URL('./data/app.db', import.meta.url));
const GAMES_API = 'https://www.freetogame.com/api';

const HOUR = 60 * 60 * 1000;
const SESSION_SHORT = 12 * HOUR;
const SESSION_REMEMBER = 30 * 24 * HOUR;
const GAMES_CACHE_TTL = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;
const MAX_BODY_BYTES = 20_000;
const MAX_LOGIN_FAILURES = 10;
const LOGIN_FAILURE_WINDOW = 15 * 60 * 1000;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const sha256 = (value) => createHash('sha256').update(value).digest('hex');

function sendJson(res, status, data) {
  res.statusCode = status;
  if (status === 204) return res.end();
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new HttpError(413, 'La petición es demasiado grande.');
    chunks.push(chunk);
  }
  let body;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, 'El cuerpo de la petición no es un JSON válido.');
  }
  if (!body || typeof body !== 'object') throw new HttpError(400, 'Datos no válidos.');
  return body;
}

function textField(body, key, label, { min = 1, max }) {
  const value = typeof body[key] === 'string' ? body[key].trim() : '';
  if (value.length < min) {
    throw new HttpError(400, min > 1 ? `${label}: mínimo ${min} caracteres.` : `${label}: campo obligatorio.`);
  }
  if (value.length > max) throw new HttpError(400, `${label}: máximo ${max} caracteres.`);
  return value;
}

function emailField(body) {
  const email = textField(body, 'email', 'Email', { max: 254 }).toLowerCase();
  if (!EMAIL_PATTERN.test(email)) throw new HttpError(400, 'El email no es válido.');
  return email;
}

/**
 * Crea el manejador de la API. Tiene la forma (req, res, next) para poder usarse
 * tanto con node:http (server/index.js) como dentro de Vite (vite.config.js).
 */
export async function createApp({
  dbPath = process.env.DB_PATH || DEFAULT_DB_PATH,
  fetchGames = fetch,
  seedDemoUser = process.env.NODE_ENV !== 'production',
} = {}) {
  const db = openDatabase(dbPath);

  const sql = {
    userByEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
    insertUser: db.prepare(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING'
    ),
    insertSession: db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)'),
    userBySession: db.prepare(`
      SELECT users.name, users.email FROM sessions
      JOIN users ON users.id = sessions.user_id
      WHERE sessions.token_hash = ? AND sessions.expires_at > ?
    `),
    deleteSession: db.prepare('DELETE FROM sessions WHERE token_hash = ?'),
    deleteExpired: db.prepare('DELETE FROM sessions WHERE expires_at <= ?'),
    insertMessage: db.prepare('INSERT INTO support_messages (name, email, message) VALUES (?, ?, ?)'),
  };

  // Cuenta de prueba que ya usaba la app. No se crea en producción.
  if (seedDemoUser && !sql.userByEmail.get('admin@mail.com')) {
    sql.insertUser.run('David Santiago', 'admin@mail.com', await hashPassword('123456'));
  }

  // Se compara contra este hash cuando el email no existe, para tardar lo mismo.
  const dummyHash = await hashPassword(randomBytes(16).toString('hex'));
  const loginFailures = new Map();
  const gamesCache = new Map();

  function createSession(user, remember) {
    const now = Date.now();
    sql.deleteExpired.run(now);
    const token = randomBytes(32).toString('hex');
    sql.insertSession.run(sha256(token), user.id, now + (remember ? SESSION_REMEMBER : SESSION_SHORT));
    return { user: { name: user.name, email: user.email }, token };
  }

  function tokenHash(req) {
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Debes iniciar sesión.');
    return sha256(token);
  }

  async function proxyGames(path, params) {
    const query = params.toString();
    const url = `${GAMES_API}/${path}${query ? `?${query}` : ''}`;
    const cached = gamesCache.get(url);
    if (cached && cached.expires > Date.now()) return cached.data;

    let response;
    let data;
    try {
      response = await fetchGames(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(10_000),
      });
      data = response.ok ? await response.json() : null;
    } catch {
      throw new HttpError(502, 'No se pudo conectar con FreeToGame.');
    }
    if (response.status === 404) {
      // FreeToGame responde 404 cuando ningún juego cumple los filtros.
      if (path === 'games') return [];
      throw new HttpError(404, 'Juego no encontrado.');
    }
    if (!response.ok) throw new HttpError(502, 'FreeToGame no está disponible en este momento.');

    if (gamesCache.size >= MAX_CACHE_ENTRIES) gamesCache.clear();
    gamesCache.set(url, { data, expires: Date.now() + GAMES_CACHE_TTL });
    return data;
  }

  const routes = {
    'POST /api/auth/register': async ({ req }) => {
      const body = await readJson(req);
      const name = textField(body, 'name', 'Nombre', { max: 60 });
      const email = emailField(body);
      const password = typeof body.password === 'string' ? body.password : '';
      if (password.length < 8) throw new HttpError(400, 'La contraseña debe tener al menos 8 caracteres.');
      if (password.length > 128) throw new HttpError(400, 'La contraseña admite como máximo 128 caracteres.');

      const { changes } = sql.insertUser.run(name, email, await hashPassword(password));
      if (!changes) throw new HttpError(409, 'Ya existe una cuenta con ese email.');
      return [201, createSession(sql.userByEmail.get(email), true)];
    },

    'POST /api/auth/login': async ({ req }) => {
      const body = await readJson(req);
      const email = emailField(body);
      const password = typeof body.password === 'string' ? body.password.slice(0, 128) : '';

      const now = Date.now();
      for (const [key, entry] of loginFailures) if (entry.expires <= now) loginFailures.delete(key);
      const failureKey = `${req.socket.remoteAddress}|${email}`;
      const failures = loginFailures.get(failureKey) ?? { count: 0, expires: now + LOGIN_FAILURE_WINDOW };
      if (failures.count >= MAX_LOGIN_FAILURES) {
        throw new HttpError(429, 'Demasiados intentos. Espera unos minutos y vuelve a probar.');
      }

      const user = sql.userByEmail.get(email);
      const valid = await verifyPassword(password, user?.password_hash ?? dummyHash);
      if (!user || !valid) {
        failures.count += 1;
        loginFailures.set(failureKey, failures);
        throw new HttpError(401, 'Email o contraseña incorrectos.');
      }
      loginFailures.delete(failureKey);
      return [200, createSession(user, body.remember === true)];
    },

    'GET /api/auth/me': async ({ req }) => {
      const user = sql.userBySession.get(tokenHash(req), Date.now());
      if (!user) throw new HttpError(401, 'Tu sesión ha caducado.');
      return [200, { user }];
    },

    'POST /api/auth/logout': async ({ req }) => {
      sql.deleteSession.run(tokenHash(req));
      return [204];
    },

    'POST /api/support': async ({ req }) => {
      const body = await readJson(req);
      const name = textField(body, 'name', 'Nombre', { max: 60 });
      const email = emailField(body);
      const message = textField(body, 'message', 'Mensaje', { min: 10, max: 2000 });
      sql.insertMessage.run(name, email, message);
      return [201, { ok: true }];
    },

    'GET /api/games': async ({ url }) => {
      const params = new URLSearchParams();
      for (const key of ['platform', 'category', 'sort-by']) {
        const value = url.searchParams.get(key);
        if (value) params.set(key, value);
      }
      return [200, await proxyGames('games', params)];
    },

    'GET /api/game': async ({ url }) => {
      const id = url.searchParams.get('id') || '';
      if (!/^\d+$/.test(id)) throw new HttpError(400, 'ID de juego no válido.');
      return [200, await proxyGames('game', new URLSearchParams({ id }))];
    },
  };

  async function handler(req, res, next) {
    const url = new URL(req.url, 'http://localhost');
    if (!url.pathname.startsWith('/api/')) {
      return next ? next() : sendJson(res, 404, { error: 'Ruta no encontrada.' });
    }
    try {
      const route = routes[`${req.method} ${url.pathname}`];
      if (!route) throw new HttpError(404, 'Ruta no encontrada.');
      const [status, data] = await route({ req, url });
      sendJson(res, status, data);
    } catch (error) {
      if (!(error instanceof HttpError)) console.error('[api]', error);
      sendJson(res, error.status ?? 500, {
        error: error instanceof HttpError ? error.message : 'Error interno del servidor.',
      });
    }
  }

  return { handler, close: () => db.close() };
}
