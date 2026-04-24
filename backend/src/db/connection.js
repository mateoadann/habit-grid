import { neon } from "@neondatabase/serverless";

let sql = null;

function getSql() {
  if (!sql) {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL no está configurado en las variables de entorno");
    }
    sql = neon(process.env.DATABASE_URL);
  }
  return sql;
}

async function query(text, params = []) {
  const db = getSql();
  let idx = 0;
  const pgText = text.replace(/\?/g, () => `$${++idx}`);
  const rows = await db(pgText, params);
  return { rows, rowCount: rows.length };
}

async function queryOne(text, params = []) {
  const { rows } = await query(text, params);
  return rows[0] || null;
}

async function initDatabase() {
  const { createTables } = await import("./schema.js");
  await createTables();
  console.log("Base de datos Postgres inicializada");
}

export { query, queryOne, initDatabase };
