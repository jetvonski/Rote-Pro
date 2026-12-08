import { setAudioModeAsync } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';

import type { RecordingOwner } from '@/db/types';

/**
 * Recordings live in the app's private Documents folder, never uploaded.
 *
 * The database stores only the FILE NAME, not the full path: on iOS the app
 * container path can change between app updates, so absolute URIs go stale.
 */
function recordingsDir(): Directory {
  const dir = new Directory(Paths.document, 'recordings');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

export function recordingFile(name: string): File {
  return new File(recordingsDir(), name);
}

/** Moves a just-finished recording (in the cache folder) into permanent storage. */
export async function storeRecording(tempUri: string, owner: RecordingOwner): Promise<string> {
  const name = `${owner.kind}-${owner.id}-${Date.now()}.m4a`;
  const src = new File(tempUri);
  await src.move(new File(recordingsDir(), name));
  return name;
}

export function deleteRecording(name: string | null | undefined): void {
  if (!name) return;
  try {
    const f = recordingFile(name);
    if (f.exists) f.delete();
  } catch (e) {
    // A leftover file is harmless; don't block the user's delete.
    console.warn('Could not delete recording', name, e);
  }
}

/** Audio session for recording. Bluetooth (AirPods) mics are allowed by expo-audio. */
export async function enterRecordingAudioMode(): Promise<void> {
  await setAudioModeAsync({
    allowsRecording: true,
    playsInSilentMode: true,
    interruptionMode: 'doNotMix',
    shouldPlayInBackground: false,
  });
}

/**
 * Audio session for playback: plays with the ringer switch on silent,
 * keeps playing when the screen locks, and pauses other apps' audio
 * (required for lock-screen / AirPods play-pause controls).
 */
export async function enterPlaybackAudioMode(): Promise<void> {
  await setAudioModeAsync({
    allowsRecording: false,
    playsInSilentMode: true,
    interruptionMode: 'doNotMix',
    shouldPlayInBackground: true,
  });
}
