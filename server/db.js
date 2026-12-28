import pg from 'pg';

// La cadena de conexión de Neon se guarda en .env (ver .env.example).
try {
  process.loadEnvFile();
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const TABLES = [
  `CREATE TABLE IF NOT EXISTS users (
    id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name          VARCHAR(60) NOT NULL,
    email         VARCHAR(254) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash CHAR(64) PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS sessions_expires_at ON sessions (expires_at)',
  `CREATE TABLE IF NOT EXISTS favorites (
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    game_id    INTEGER NOT NULL,
    title      TEXT NOT NULL,
    thumbnail  TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, game_id)
  )`,
  `CREATE TABLE IF NOT EXISTS support_messages (
    id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
    name       VARCHAR(60) NOT NULL,
    email      VARCHAR(254) NOT NULL,
    message    TEXT NOT NULL,
    topic      TEXT NOT NULL DEFAULT 'otro',
    status     TEXT NOT NULL DEFAULT 'pendiente',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT support_messages_status_check
      CHECK (status IN ('pendiente', 'en_proceso', 'respondido', 'resuelto'))
  )`,
  `CREATE TABLE IF NOT EXISTS support_replies (
    id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    message_id INTEGER NOT NULL REFERENCES support_messages(id) ON DELETE CASCADE,
    from_admin BOOLEAN NOT NULL,
    body       TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  'CREATE INDEX IF NOT EXISTS support_replies_message_id ON support_replies (message_id)',
];

/** Crea las tablas que falten y actualiza las de versiones anteriores sin perder datos. */
export async function createTables(db) {
  for (const statement of TABLES) await db.query(statement);

  // La primera versión de support_messages no tenía "topic" y solo admitía dos estados.
  const { rows } = await db.query(
    `SELECT 1 FROM information_schema.columns
     WHERE table_schema = current_schema() AND table_name = 'support_messages' AND column_name = 'topic'`
  );
  if (rows.length === 0) {
    await db.query(
      `ALTER TABLE support_messages
         ADD COLUMN IF NOT EXISTS topic TEXT NOT NULL DEFAULT 'otro',
         DROP CONSTRAINT IF EXISTS support_messages_status_check,
         ADD CONSTRAINT support_messages_status_check
           CHECK (status IN ('pendiente', 'en_proceso', 'respondido', 'resuelto'))`
    );
  }
}

/** Devuelve el pool de conexiones a PostgreSQL. */
export function openPool(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) throw new Error('falta DATABASE_URL en el archivo .env');
  const pool = new pg.Pool({
    // Con "require", pg avisa de un cambio futuro; "verify-full" es lo que ya hace hoy.
    connectionString: connectionString.replace('sslmode=require', 'sslmode=verify-full'),
    max: 5,
    connectionTimeoutMillis: 15_000,
  });
  // Neon cierra las conexiones cuando se suspende; sin esto, Node se detendría.
  pool.on('error', (error) => console.warn(`[api] Conexión cerrada: ${error.message}`));
  return pool;
}
