import { query } from "./connection.js";

async function createTables() {
  await query(`
    CREATE TABLE IF NOT EXISTS schema_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS units (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      abbreviation TEXT NOT NULL UNIQUE,
      is_predefined BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS habits (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      emoji TEXT DEFAULT '🎯',
      description TEXT DEFAULT '',
      unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE RESTRICT,
      minimum REAL NOT NULL DEFAULT 1,
      type TEXT NOT NULL DEFAULT 'positive',
      user_id TEXT REFERENCES users(id),
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS contributions (
      id SERIAL PRIMARY KEY,
      habit_id TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 1,
      source TEXT NOT NULL DEFAULT 'manual',
      metadata JSONB NOT NULL DEFAULT '{}',
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      UNIQUE(habit_id, date, source)
    )
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS integrations (
      id TEXT PRIMARY KEY,
      habit_id TEXT REFERENCES habits(id) ON DELETE SET NULL,
      access_token TEXT,
      refresh_token TEXT,
      expires_at INTEGER,
      config JSONB NOT NULL DEFAULT '{}',
      last_sync_at TIMESTAMP,
      status TEXT NOT NULL DEFAULT 'disconnected',
      user_id TEXT REFERENCES users(id),
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);

  await query(`CREATE INDEX IF NOT EXISTS idx_contributions_habit_date ON contributions(habit_id, date)`);
  await query(`CREATE INDEX IF NOT EXISTS idx_contributions_date ON contributions(date)`);
  await query(`CREATE INDEX IF NOT EXISTS idx_habits_unit ON habits(unit_id)`);

  // Seed predefined units
  const PREDEFINED_UNITS = [
    ["Veces", "vec"],
    ["Minutos", "min"],
    ["Horas", "hs"],
    ["Páginas", "pág"],
    ["Kilómetros", "km"],
    ["Litros", "lt"],
    ["Repeticiones", "rep"],
  ];

  for (const [name, abbreviation] of PREDEFINED_UNITS) {
    await query(
      "INSERT INTO units (name, abbreviation, is_predefined) VALUES (?, ?, TRUE) ON CONFLICT (name) DO NOTHING",
      [name, abbreviation]
    );
  }

  await query("INSERT INTO schema_meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value", ["version", "3"]);
}

export { createTables };
