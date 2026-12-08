import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'rotepro.db';

/**
 * Schema migrations, applied in order. Each entry moves the database from
 * version N to N+1 (tracked with SQLite's PRAGMA user_version).
 * Never edit a migration that has shipped; add a new one instead.
 */
const MIGRATIONS: string[] = [
  // v1: initial schema
  `
  CREATE TABLE settings (
    key   TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );

  -- Append-only record of every acceptance or withdrawal of terms/consents.
  CREATE TABLE consent_log (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    kind        TEXT NOT NULL CHECK (kind IN ('terms', 'cloud_ai')),
    action      TEXT NOT NULL CHECK (action IN ('accepted', 'withdrawn')),
    version     TEXT NOT NULL,
    occurred_at TEXT NOT NULL
  );

  CREATE TABLE aircraft_profiles (
    id           TEXT PRIMARY KEY NOT NULL,
    aircraft     TEXT NOT NULL,
    grading_mode TEXT NOT NULL CHECK (grading_mode IN ('verbatim', 'meaning')),
    created_at   TEXT NOT NULL,
    updated_at   TEXT NOT NULL
  );

  CREATE TABLE emergency_procedures (
    id             TEXT PRIMARY KEY NOT NULL,
    profile_id     TEXT NOT NULL REFERENCES aircraft_profiles(id) ON DELETE CASCADE,
    title          TEXT NOT NULL,
    position       INTEGER NOT NULL,
    recording_file TEXT,
    created_at     TEXT NOT NULL,
    updated_at     TEXT NOT NULL
  );
  CREATE INDEX idx_eps_profile ON emergency_procedures(profile_id, position);

  CREATE TABLE ep_steps (
    id       TEXT PRIMARY KEY NOT NULL,
    ep_id    TEXT NOT NULL REFERENCES emergency_procedures(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    text     TEXT NOT NULL
  );
  CREATE INDEX idx_steps_ep ON ep_steps(ep_id, position);

  CREATE TABLE limitations (
    id             TEXT PRIMARY KEY NOT NULL,
    profile_id     TEXT NOT NULL REFERENCES aircraft_profiles(id) ON DELETE CASCADE,
    name           TEXT NOT NULL,
    value          TEXT NOT NULL,
    recording_file TEXT,
    created_at     TEXT NOT NULL,
    updated_at     TEXT NOT NULL
  );
  CREATE INDEX idx_limits_profile ON limitations(profile_id);
  `,
];

export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;

  while (version < MIGRATIONS.length) {
    const sql = MIGRATIONS[version];
    const next = version + 1;
    // Runs in SQLiteProvider's onInit, before any other query, so a plain
    // transaction is safe here.
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
      await db.execAsync(`PRAGMA user_version = ${next}`);
    });
    version = next;
  }
}
