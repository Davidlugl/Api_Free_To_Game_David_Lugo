import { createHash, randomBytes } from 'node:crypto';
import { createTables, openPool } from './db.js';
import { createMailer } from './mailer.js';
import { hashPassword, verifyPassword } from './password.js';

const GAMES_API = 'https://www.freetogame.com/api';

const HOUR_SECONDS = 60 * 60;
const SESSION_SHORT = 12 * HOUR_SECONDS;
const SESSION_REMEMBER = 30 * 24 * HOUR_SECONDS;
const GAMES_CACHE_TTL = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;
const MAX_BODY_BYTES = 20_000;
const MAX_LOGIN_FAILURES = 10;
const LOGIN_FAILURE_WINDOW = 15 * 60 * 1000;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Los textos que ve la gente están en src/constants/support.js
const MESSAGE_STATUSES = ['pendiente', 'en_proceso', 'respondido', 'resuelto'];
const MESSAGE_TOPICS = ['cuenta', 'juego', 'error', 'sugerencia', 'otro'];
const REPLIES_COLUMN = `COALESCE((
  SELECT json_agg(json_build_object(
    'id', r.id, 'from_admin', r.from_admin, 'body', r.body, 'created_at', r.created_at
  ) ORDER BY r.id)
  FROM support_replies r WHERE r.message_id = m.id
), '[]') AS replies`;
const DB_DOWN_MESSAGE = 'La base de datos no responde. Vuelve a probar en unos segundos.';

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const publicUser = ({ name, email, role }) => ({ name, email, role });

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
  // PostgreSQL no admite el carácter nulo en los textos.
  const value = typeof body[key] === 'string' ? body[key].replaceAll('\0', '').trim() : '';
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

function idParam(url) {
  const id = url.searchParams.get('id') || '';
  if (!/^\d{1,9}$/.test(id)) throw new HttpError(400, 'ID no válido.');
  return Number(id);
}

/**
 * Crea el manejador de la API. Tiene la forma (req, res, next) para poder usarse
 * tanto con node:http (server/index.js) como dentro de Vite (vite.config.js).
 */
export async function createApp({
  openDb = openPool,
  fetchGames = fetch,
  admin = { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD },
  sendSupportEmail = createMailer(),
} = {}) {
  // Se compara contra este hash cuando el email no existe, para tardar lo mismo.
  const dummyHash = await hashPassword(randomBytes(16).toString('hex'));
  const loginFailures = new Map();
  const gamesCache = new Map();

  async function connect() {
    const pool = openDb();
    try {
      await createTables(pool);
      await createAdmin(pool);
    } catch (error) {
      await pool.end();
      throw error;
    }
    return pool;
  }

  async function createAdmin(pool) {
    if (!admin.email || !admin.password) return;
    if (admin.password.length < 8) {
      console.warn('[api] ADMIN_PASSWORD necesita al menos 8 caracteres; no se crea el administrador.');
      return;
    }
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ('Administrador', $1, $2, 'admin')
       ON CONFLICT (email) DO NOTHING`,
      [admin.email.trim().toLowerCase(), await hashPassword(admin.password)]
    );
  }

  // Si la base de datos no responde, la app arranca igual y se reintenta en la siguiente petición.
  let poolPromise = null;
  function getPool() {
    poolPromise ??= connect().catch((error) => {
      poolPromise = null;
      throw error;
    });
    return poolPromise;
  }

  /** Devuelve las filas del resultado. */
  async function query(sql, params = []) {
    try {
      const pool = await getPool();
      return (await pool.query(sql, params)).rows;
    } catch (error) {
      // Los errores de SQL traen "severity"; el resto (y los 57P, servidor apagándose) son de conexión.
      if (error.severity && !error.code?.startsWith('57P')) throw error;
      console.warn(`[api] Sin conexión con la base de datos: ${error.message || error.code}`);
      throw new HttpError(503, DB_DOWN_MESSAGE);
    }
  }

  async function createSession(user, remember) {
    await query('DELETE FROM sessions WHERE expires_at <= now()');
    const token = randomBytes(32).toString('hex');
    await query(
      'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(secs => $3))',
      [sha256(token), user.id, remember ? SESSION_REMEMBER : SESSION_SHORT]
    );
    return { user: publicUser(user), token };
  }

  function tokenHash(req) {
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Debes iniciar sesión.');
    return sha256(token);
  }

  async function requireUser(req) {
    const [user] = await query(
      `SELECT users.id, users.name, users.email, users.role FROM sessions
       JOIN users ON users.id = sessions.user_id
       WHERE sessions.token_hash = $1 AND sessions.expires_at > now()`,
      [tokenHash(req)]
    );
    if (!user) throw new HttpError(401, 'Tu sesión ha caducado.');
    return user;
  }

  async function requireAdmin(req) {
    const user = await requireUser(req);
    if (user.role !== 'admin') throw new HttpError(403, 'No tienes permiso para ver esto.');
  }

  async function proxyGames(path, params) {
    const search = params.toString();
    const url = `${GAMES_API}/${path}${search ? `?${search}` : ''}`;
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

  const getGame = (id) => proxyGames('game', new URLSearchParams({ id }));

  const routes = {
    'POST /api/auth/register': async ({ req }) => {
      const body = await readJson(req);
      const name = textField(body, 'name', 'Nombre', { max: 60 });
      const email = emailField(body);
      const password = typeof body.password === 'string' ? body.password : '';
      if (password.length < 8) throw new HttpError(400, 'La contraseña debe tener al menos 8 caracteres.');
      if (password.length > 128) throw new HttpError(400, 'La contraseña admite como máximo 128 caracteres.');

      const passwordHash = await hashPassword(password);
      const [user] = await query(
        `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
         ON CONFLICT (email) DO NOTHING RETURNING id, name, email, role`,
        [name, email, passwordHash]
      );
      if (!user) throw new HttpError(409, 'Ya existe una cuenta con ese email.');
      return [201, await createSession(user, true)];
    },

    'POST /api/auth/login': async ({ req }) => {
      const body = await readJson(req);
      const email = emailField(body);
      const password = typeof body.password === 'string' ? body.password.slice(0, 128) : '';

      const now = Date.now();
      for (const [key, entry] of loginFailures) if (entry.expires <= now) loginFailures.delete(key);
      // En Vercel la IP real llega en esta cabecera, que Vercel no deja falsificar.
      const ip = process.env.VERCEL ? req.headers['x-forwarded-for'] : req.socket.remoteAddress;
      const failureKey = `${ip}|${email}`;
      const failures = loginFailures.get(failureKey) ?? { count: 0, expires: now + LOGIN_FAILURE_WINDOW };
      if (failures.count >= MAX_LOGIN_FAILURES) {
        throw new HttpError(429, 'Demasiados intentos. Espera unos minutos y vuelve a probar.');
      }

      const [user] = await query('SELECT * FROM users WHERE email = $1', [email]);
      const valid = await verifyPassword(password, user?.password_hash ?? dummyHash);
      if (!user || !valid) {
        failures.count += 1;
        loginFailures.set(failureKey, failures);
        throw new HttpError(401, 'Email o contraseña incorrectos.');
      }
      loginFailures.delete(failureKey);
      return [200, await createSession(user, body.remember === true)];
    },

    'GET /api/auth/me': async ({ req }) => [200, { user: publicUser(await requireUser(req)) }],

    'POST /api/auth/logout': async ({ req }) => {
      await query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash(req)]);
      return [204];
    },

    'GET /api/favorites': async ({ req }) => {
      const user = await requireUser(req);
      return [200, await query(
        `SELECT game_id AS id, title, thumbnail FROM favorites
         WHERE user_id = $1 ORDER BY created_at DESC, game_id DESC`,
        [user.id]
      )];
    },

    'POST /api/favorites': async ({ req, url }) => {
      const user = await requireUser(req);
      // El título y la imagen salen de FreeToGame, no de lo que envíe el navegador.
      const { id, title, thumbnail } = await getGame(idParam(url));
      await query(
        `INSERT INTO favorites (user_id, game_id, title, thumbnail) VALUES ($1, $2, $3, $4)
         ON CONFLICT DO NOTHING`,
        [user.id, id, title, thumbnail]
      );
      return [201, { id, title, thumbnail }];
    },

    'DELETE /api/favorites': async ({ req, url }) => {
      const user = await requireUser(req);
      await query('DELETE FROM favorites WHERE user_id = $1 AND game_id = $2', [user.id, idParam(url)]);
      return [204];
    },

    'POST /api/support': async ({ req }) => {
      const user = req.headers.authorization ? await requireUser(req) : null;
      const body = await readJson(req);
      const name = textField(body, 'name', 'Nombre', { max: 60 });
      const email = emailField(body);
      const message = textField(body, 'message', 'Mensaje', { min: 10, max: 2000 });
      const topic = body.topic ?? 'otro';
      if (!MESSAGE_TOPICS.includes(topic)) throw new HttpError(400, 'Motivo no válido.');
      await query(
        'INSERT INTO support_messages (user_id, name, email, message, topic) VALUES ($1, $2, $3, $4, $5)',
        [user?.id ?? null, name, email, message, topic]
      );
      // Se espera al envío porque Vercel puede parar la función al responder.
      // Si el correo falla, el mensaje ya está guardado y se ve en la página Mensajes.
      try {
        await sendSupportEmail?.({ name, email, message, topic });
      } catch (error) {
        console.error(`[api] No se pudo enviar el aviso por correo: ${error.message}`);
      }
      return [201, { ok: true }];
    },

    // Mensajes propios, con sus respuestas
    'GET /api/support': async ({ req }) => {
      const user = await requireUser(req);
      return [200, await query(
        `SELECT m.id, m.message, m.topic, m.status, m.created_at, ${REPLIES_COLUMN}
         FROM support_messages m WHERE m.user_id = $1 ORDER BY m.id DESC LIMIT 50`,
        [user.id]
      )];
    },

    // Quien escribió contesta: el mensaje vuelve a quedar pendiente
    'POST /api/support/replies': async ({ req, url }) => {
      const user = await requireUser(req);
      const text = textField(await readJson(req), 'body', 'Respuesta', { max: 2000 });
      const [reply] = await query(
        `WITH target AS (
           UPDATE support_messages SET status = 'pendiente' WHERE id = $1 AND user_id = $2 RETURNING id
         )
         INSERT INTO support_replies (message_id, from_admin, body)
         SELECT id, false, $3::text FROM target RETURNING id, from_admin, body, created_at`,
        [idParam(url), user.id, text]
      );
      if (!reply) throw new HttpError(404, 'Mensaje no encontrado.');
      return [201, reply];
    },

    'GET /api/admin/messages': async ({ req }) => {
      await requireAdmin(req);
      return [200, await query(
        `SELECT m.id, m.name, m.email, m.message, m.topic, m.status, m.created_at,
                m.user_id IS NOT NULL AS has_account, ${REPLIES_COLUMN}
         FROM support_messages m ORDER BY m.status = 'resuelto', m.id DESC LIMIT 200`
      )];
    },

    'POST /api/admin/replies': async ({ req, url }) => {
      await requireAdmin(req);
      const text = textField(await readJson(req), 'body', 'Respuesta', { max: 2000 });
      const [reply] = await query(
        `WITH target AS (
           UPDATE support_messages SET status = 'respondido'
           WHERE id = $1 AND user_id IS NOT NULL RETURNING id
         )
         INSERT INTO support_replies (message_id, from_admin, body)
         SELECT id, true, $2::text FROM target RETURNING id, from_admin, body, created_at`,
        [idParam(url), text]
      );
      if (!reply) throw new HttpError(404, 'El mensaje ya no existe o se envió sin cuenta.');
      return [201, reply];
    },

    'DELETE /api/admin/messages': async ({ req, url }) => {
      await requireAdmin(req);
      await query('DELETE FROM support_messages WHERE id = $1', [idParam(url)]);
      return [204];
    },

    'PATCH /api/admin/messages': async ({ req, url }) => {
      await requireAdmin(req);
      const id = idParam(url);
      const { status } = await readJson(req);
      if (!MESSAGE_STATUSES.includes(status)) throw new HttpError(400, 'Estado no válido.');
      await query('UPDATE support_messages SET status = $1 WHERE id = $2', [status, id]);
      return [204];
    },

    'GET /api/games': async ({ url }) => {
      const params = new URLSearchParams();
      for (const key of ['platform', 'category', 'sort-by']) {
        const value = url.searchParams.get(key);
        if (value) params.set(key, value);
      }
      return [200, await proxyGames('games', params)];
    },

    'GET /api/game': async ({ url }) => [200, await getGame(idParam(url))],
  };

  function toHttpError(error) {
    if (error instanceof HttpError) return error;
    console.error('[api]', error);
    return new HttpError(500, 'Error interno del servidor.');
  }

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
      const { status, message } = toHttpError(error);
      sendJson(res, status, { error: message });
    }
  }

  try {
    await getPool();
  } catch (error) {
    console.warn(`[api] Sin conexión con la base de datos: ${error.message || error.code}`);
  }

  const close = async () => {
    const pool = await poolPromise?.catch(() => null);
    await pool?.end();
  };

  return { handler, close };
}
