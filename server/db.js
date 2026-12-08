// Database layer: real Postgres when DATABASE_URL is set (Replit's built-in
// PostgreSQL), otherwise an embedded Postgres (PGlite) stored in ./.data so the
// app runs locally with zero setup.
import fs from 'node:fs';
import path from 'node:path';

let impl;

export async function initDb() {
  if (process.env.DATABASE_URL) {
    const pg = (await import('pg')).default;
    const pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: /sslmode=disable|localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL)
        ? false
        : { rejectUnauthorized: false },
    });
    impl = {
      kind: 'postgres',
      query: (text, params) => pool.query(text, params),
      exec: (text) => pool.query(text),
    };
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    const dir = path.resolve('.data/pglite');
    fs.mkdirSync(dir, { recursive: true });
    const db = new PGlite(dir);
    await db.waitReady;
    impl = {
      kind: 'pglite',
      query: (text, params) => db.query(text, params),
      exec: (text) => db.exec(text),
    };
  }
  console.log(`[db] using ${impl.kind}`);
  return impl;
}

export async function q(text, params = []) {
  const res = await impl.query(text, params);
  return res.rows;
}

export async function one(text, params = []) {
  const rows = await q(text, params);
  return rows[0] || null;
}

export async function exec(text) {
  return impl.exec(text);
}
