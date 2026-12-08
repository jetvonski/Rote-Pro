import type { SQLiteDatabase } from 'expo-sqlite';
import { randomUUID } from 'expo-crypto';

import type { Limitation } from './types';

type LimitRow = {
  id: string;
  profile_id: string;
  name: string;
  value: string;
  recording_file: string | null;
  created_at: string;
  updated_at: string;
};

const toLimit = (r: LimitRow): Limitation => ({
  id: r.id,
  profileId: r.profile_id,
  name: r.name,
  value: r.value,
  recordingFile: r.recording_file,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export async function listLimitations(db: SQLiteDatabase, profileId: string): Promise<Limitation[]> {
  const rows = await db.getAllAsync<LimitRow>(
    'SELECT * FROM limitations WHERE profile_id = ? ORDER BY name COLLATE NOCASE ASC',
    profileId,
  );
  return rows.map(toLimit);
}

export async function getLimitation(db: SQLiteDatabase, id: string): Promise<Limitation | null> {
  const row = await db.getFirstAsync<LimitRow>('SELECT * FROM limitations WHERE id = ?', id);
  return row ? toLimit(row) : null;
}

export async function saveLimitation(
  db: SQLiteDatabase,
  input: { id?: string; profileId: string; name: string; value: string },
): Promise<string> {
  const at = new Date().toISOString();
  if (input.id) {
    await db.runAsync(
      'UPDATE limitations SET name = ?, value = ?, updated_at = ? WHERE id = ?',
      input.name.trim(),
      input.value.trim(),
      at,
      input.id,
    );
    return input.id;
  }
  const id = randomUUID();
  await db.runAsync(
    'INSERT INTO limitations (id, profile_id, name, value, recording_file, created_at, updated_at) VALUES (?, ?, ?, ?, NULL, ?, ?)',
    id,
    input.profileId,
    input.name.trim(),
    input.value.trim(),
    at,
    at,
  );
  return id;
}

/** Returns the recording file name (if any) so the caller can delete the audio. */
export async function deleteLimitation(db: SQLiteDatabase, id: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ recording_file: string | null }>(
    'SELECT recording_file FROM limitations WHERE id = ?',
    id,
  );
  await db.runAsync('DELETE FROM limitations WHERE id = ?', id);
  return row?.recording_file ?? null;
}

export async function setLimitationRecording(
  db: SQLiteDatabase,
  id: string,
  file: string | null,
): Promise<void> {
  await db.runAsync(
    'UPDATE limitations SET recording_file = ?, updated_at = ? WHERE id = ?',
    file,
    new Date().toISOString(),
    id,
  );
}
