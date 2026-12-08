import {
  RecordingPresets,
  requestNotificationPermissionsAsync,
  requestRecordingPermissionsAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, Text, View } from 'react-native';

import {
  deleteRecording,
  enterPlaybackAudioMode,
  enterRecordingAudioMode,
  recordingFile,
  storeRecording,
} from '@/audio/recordings';
import { Button, Card, Heading } from '@/components/ui';
import type { RecordingOwner } from '@/db/types';
import { fontSize, minTouch, spacing, useColors } from '@/theme';

const fmt = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

let askedNotificationPermission = false;

/**
 * Record yourself reading an item, play it back, optionally on a loop.
 * Playback keeps going with the screen locked, and AirPods / lock-screen
 * play-pause controls work while it plays.
 */
export function RecordingPanel({
  owner,
  file,
  title,
  onChange,
}: {
  owner: RecordingOwner;
  /** Current recording file name, or null. */
  file: string | null;
  /** Shown on the lock screen while playing. */
  title: string;
  /** Persist the new file name (or null after delete). */
  onChange: (file: string | null) => Promise<void>;
}) {
  const c = useColors();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recState = useAudioRecorderState(recorder, 250);
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [repeat, setRepeat] = useState(false);
  const [busy, setBusy] = useState(false);
  const lockScreenActive = useRef(false);

  // Load the recording into the player whenever it changes.
  useEffect(() => {
    if (file) {
      const f = recordingFile(file);
      if (f.exists) player.replace({ uri: f.uri });
    }
  }, [file, player]);

  useEffect(() => {
    // `loop` is a native property setter; this is expo-audio's documented API.
    // eslint-disable-next-line react-hooks/immutability
    player.loop = repeat;
  }, [repeat, player]);

  const startRecording = async () => {
    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Microphone needed', 'Allow microphone access in Settings to record.');
      return;
    }
    player.pause();
    await enterRecordingAudioMode();
    await recorder.prepareToRecordAsync();
    recorder.record();
  };

  const onRecordPress = async () => {
    if (busy) return;
    if (recState.isRecording) {
      setBusy(true);
      try {
        await recorder.stop();
        const uri = recorder.uri;
        if (!uri) throw new Error('No recording was produced.');
        const name = await storeRecording(uri, owner);
        const old = file;
        await onChange(name);
        deleteRecording(old);
        await enterPlaybackAudioMode();
      } catch (e) {
        Alert.alert('Recording failed', String(e));
      } finally {
        setBusy(false);
      }
      return;
    }
    if (file) {
      Alert.alert('Replace recording?', 'Your existing recording will be replaced.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Record again', style: 'destructive', onPress: () => startRecording() },
      ]);
    } else {
      await startRecording();
    }
  };

  const onPlayPress = async () => {
    if (status.playing) {
      player.pause();
      return;
    }
    await enterPlaybackAudioMode();
    if (status.duration > 0 && status.currentTime >= status.duration - 0.2) {
      await player.seekTo(0);
    }
    if (!lockScreenActive.current) {
      if (Platform.OS === 'android' && !askedNotificationPermission) {
        askedNotificationPermission = true;
        try {
          // Android 13+ needs this to show media controls in the notification shade.
          await requestNotificationPermissionsAsync();
        } catch {
          /* not fatal */
        }
      }
      player.setActiveForLockScreen(true, { title, artist: 'Rote Pro' });
      lockScreenActive.current = true;
    }
    player.play();
  };

  const onDelete = () => {
    Alert.alert('Delete recording?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          player.pause();
          const old = file;
          await onChange(null);
          deleteRecording(old);
        },
      },
    ]);
  };

  const recording = recState.isRecording;

  return (
    <Card>
      <Heading>Voice recording</Heading>

      <Button
        label={recording ? `■ Stop recording  ${fmt(recState.durationMillis / 1000)}` : file ? '● Record again' : '● Record'}
        variant={recording ? 'danger' : 'secondary'}
        onPress={onRecordPress}
        disabled={busy}
        accessibilityHint="Records your voice reading this item. Stays on this device."
      />

      {file && !recording ? (
        <>
          <Button
            label={status.playing ? '❚❚ Pause' : '▶ Play'}
            onPress={onPlayPress}
            accessibilityHint="AirPods and lock screen controls also pause and resume"
          />
          <Text style={{ color: c.textMuted, fontSize: fontSize.label, textAlign: 'center' }}>
            {fmt(status.currentTime)} / {fmt(status.duration)}
          </Text>

          <Pressable
            accessibilityRole="switch"
            accessibilityState={{ checked: repeat }}
            accessibilityLabel="Repeat this one"
            onPress={() => setRepeat((r) => !r)}
            style={{
              minHeight: minTouch,
              borderRadius: 12,
              borderWidth: 2,
              borderColor: repeat ? c.primary : c.border,
              backgroundColor: repeat ? c.primary : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: spacing.md,
            }}
          >
            <Text style={{ fontSize: fontSize.button, fontWeight: '700', color: repeat ? c.onPrimary : c.text }}>
              🔁 Repeat this one: {repeat ? 'ON' : 'OFF'}
            </Text>
          </Pressable>

          <View style={{ alignItems: 'center' }}>
            <Pressable accessibilityRole="button" onPress={onDelete} hitSlop={12}>
              <Text style={{ color: c.danger, fontSize: fontSize.label, padding: spacing.sm }}>Delete recording</Text>
            </Pressable>
          </View>
        </>
      ) : null}
    </Card>
  );
}
