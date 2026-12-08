import type { SQLiteDatabase } from 'expo-sqlite';
import { randomUUID } from 'expo-crypto';

import type {
  AircraftProfile,
  ConsentAction,
  ConsentKind,
  ConsentRecord,
  GradingMode,
} from './types';

const nowIso = () => new Date().toISOString();

// ---------- key/value settings ----------

export const SettingKeys = {
  termsAcceptedVersion: 'terms_accepted_version',
  termsAcceptedAt: 'terms_accepted_at',
  activeProfileId: 'active_profile_id',
  cloudAiEnabled: 'cloud_ai_enabled',
  cloudAiConsentVersion: 'cloud_ai_consent_version',
  cloudAiConsentAt: 'cloud_ai_consent_at',
} as const;

export async function getSetting(db: SQLiteDatabase, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    key,
  );
  return row?.value ?? null;
}

async function setSetting(db: SQLiteDatabase, key: string, value: string): Promise<void> {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    value,
  );
}

// ---------- consent ----------

async function logConsent(
  db: SQLiteDatabase,
  kind: ConsentKind,
  action: ConsentAction,
  version: string,
  at: string,
): Promise<void> {
  await db.runAsync(
    'INSERT INTO consent_log (kind, action, version, occurred_at) VALUES (?, ?, ?, ?)',
    kind,
    action,
    version,
    at,
  );
}

export async function acceptTerms(db: SQLiteDatabase, version: string): Promise<string> {
  const at = nowIso();
  await db.withTransactionAsync(async () => {
    await setSetting(db, SettingKeys.termsAcceptedVersion, version);
    await setSetting(db, SettingKeys.termsAcceptedAt, at);
    await logConsent(db, 'terms', 'accepted', version, at);
  });
  return at;
}

export async function enableCloudAi(db: SQLiteDatabase, consentVersion: string): Promise<string> {
  const at = nowIso();
  await db.withTransactionAsync(async () => {
    await setSetting(db, SettingKeys.cloudAiEnabled, 'true');
    await setSetting(db, SettingKeys.cloudAiConsentVersion, consentVersion);
    await setSetting(db, SettingKeys.cloudAiConsentAt, at);
    await logConsent(db, 'cloud_ai', 'accepted', consentVersion, at);
  });
  return at;
}

export async function disableCloudAi(db: SQLiteDatabase, consentVersion: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await setSetting(db, SettingKeys.cloudAiEnabled, 'false');
    await logConsent(db, 'cloud_ai', 'withdrawn', consentVersion, nowIso());
  });
}

export async function getConsentLog(db: SQLiteDatabase): Promise<ConsentRecord[]> {
  const rows = await db.getAllAsync<{
    id: number;
    kind: ConsentKind;
    action: ConsentAction;
    version: string;
    occurred_at: string;
  }>('SELECT * FROM consent_log ORDER BY id DESC');
  return rows.map((r) => ({
    id: r.id,
    kind: r.kind,
    action: r.action,
    version: r.version,
    occurredAt: r.occurred_at,
  }));
}

// ---------- aircraft profile ----------

type ProfileRow = {
  id: string;
  aircraft: string;
  grading_mode: GradingMode;
  created_at: string;
  updated_at: string;
};

const toProfile = (r: ProfileRow): AircraftProfile => ({
  id: r.id,
  aircraft: r.aircraft,
  gradingMode: r.grading_mode,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export async function getActiveProfile(db: SQLiteDatabase): Promise<AircraftProfile | null> {
  const id = await getSetting(db, SettingKeys.activeProfileId);
  if (!id) return null;
  const row = await db.getFirstAsync<ProfileRow>('SELECT * FROM aircraft_profiles WHERE id = ?', id);
  return row ? toProfile(row) : null;
}

/** Creates the profile if there is none yet, otherwise updates the active one. */
export async function saveActiveProfile(
  db: SQLiteDatabase,
  aircraft: string,
  gradingMode: GradingMode,
): Promise<AircraftProfile> {
  const existing = await getActiveProfile(db);
  const at = nowIso();
  if (existing) {
    await db.runAsync(
      'UPDATE aircraft_profiles SET aircraft = ?, grading_mode = ?, updated_at = ? WHERE id = ?',
      aircraft,
      gradingMode,
      at,
      existing.id,
    );
    return { ...existing, aircraft, gradingMode, updatedAt: at };
  }
  const id = randomUUID();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'INSERT INTO aircraft_profiles (id, aircraft, grading_mode, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      id,
      aircraft,
      gradingMode,
      at,
      at,
    );
    await setSetting(db, SettingKeys.activeProfileId, id);
  });
  return { id, aircraft, gradingMode, createdAt: at, updatedAt: at };
}
