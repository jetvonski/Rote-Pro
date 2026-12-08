import type { SQLiteDatabase } from 'expo-sqlite';
import { randomUUID } from 'expo-crypto';

import type { EmergencyProcedure, EmergencyProcedureWithSteps, EpStep } from './types';

type EpRow = {
  id: string;
  profile_id: string;
  title: string;
  position: number;
  recording_file: string | null;
  created_at: string;
  updated_at: string;
};

const toEp = (r: EpRow): EmergencyProcedure => ({
  id: r.id,
  profileId: r.profile_id,
  title: r.title,
  position: r.position,
  recordingFile: r.recording_file,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export async function listEps(db: SQLiteDatabase, profileId: string): Promise<EmergencyProcedure[]> {
  const rows = await db.getAllAsync<EpRow>(
    'SELECT * FROM emergency_procedures WHERE profile_id = ? ORDER BY position ASC',
    profileId,
  );
  return rows.map(toEp);
}

export async function getEp(db: SQLiteDatabase, id: string): Promise<EmergencyProcedureWithSteps | null> {
  const row = await db.getFirstAsync<EpRow>('SELECT * FROM emergency_procedures WHERE id = ?', id);
  if (!row) return null;
  const steps = await db.getAllAsync<EpStep>(
    'SELECT id, position, text FROM ep_steps WHERE ep_id = ? ORDER BY position ASC',
    id,
  );
  return { ...toEp(row), steps };
}

/**
 * Inserts or updates an EP and replaces its steps with `stepTexts`, in order.
 * Empty steps are dropped. Returns the EP id.
 */
export async function saveEp(
  db: SQLiteDatabase,
  input: { id?: string; profileId: string; title: string; stepTexts: string[] },
): Promise<string> {
  const at = new Date().toISOString();
  const id = input.id ?? randomUUID();
  const steps = input.stepTexts.map((s) => s.trim()).filter((s) => s.length > 0);

  await db.withExclusiveTransactionAsync(async (txn) => {
    if (input.id) {
      await txn.runAsync(
        'UPDATE emergency_procedures SET title = ?, updated_at = ? WHERE id = ?',
        input.title.trim(),
        at,
        id,
      );
      await txn.runAsync('DELETE FROM ep_steps WHERE ep_id = ?', id);
    } else {
      const max = await txn.getFirstAsync<{ m: number | null }>(
        'SELECT MAX(position) AS m FROM emergency_procedures WHERE profile_id = ?',
        input.profileId,
      );
      await txn.runAsync(
        'INSERT INTO emergency_procedures (id, profile_id, title, position, recording_file, created_at, updated_at) VALUES (?, ?, ?, ?, NULL, ?, ?)',
        id,
        input.profileId,
        input.title.trim(),
        (max?.m ?? -1) + 1,
        at,
        at,
      );
    }
    for (let i = 0; i < steps.length; i++) {
      await txn.runAsync(
        'INSERT INTO ep_steps (id, ep_id, position, text) VALUES (?, ?, ?, ?)',
        randomUUID(),
        id,
        i,
        steps[i],
      );
    }
  });
  return id;
}

/** Returns the recording file name (if any) so the caller can delete the audio. */
export async function deleteEp(db: SQLiteDatabase, id: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ recording_file: string | null }>(
    'SELECT recording_file FROM emergency_procedures WHERE id = ?',
    id,
  );
  await db.runAsync('DELETE FROM emergency_procedures WHERE id = ?', id);
  return row?.recording_file ?? null;
}

/** Persists a new order. `orderedIds` must contain every EP of the profile. */
export async function reorderEps(db: SQLiteDatabase, orderedIds: string[]): Promise<void> {
  await db.withExclusiveTransactionAsync(async (txn) => {
    for (let i = 0; i < orderedIds.length; i++) {
      await txn.runAsync('UPDATE emergency_procedures SET position = ? WHERE id = ?', i, orderedIds[i]);
    }
  });
}

export async function setEpRecording(db: SQLiteDatabase, id: string, file: string | null): Promise<void> {
  await db.runAsync(
    'UPDATE emergency_procedures SET recording_file = ?, updated_at = ? WHERE id = ?',
    file,
    new Date().toISOString(),
    id,
  );
}
