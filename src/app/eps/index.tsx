import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { deleteRecording } from '@/audio/recordings';
import { Body, Button, IconButton, Screen } from '@/components/ui';
import { deleteEp, listEps, reorderEps } from '@/db/epRepo';
import type { EmergencyProcedure } from '@/db/types';
import { useAppState } from '@/state/AppState';
import { fontSize, minTouch, spacing, useColors } from '@/theme';

export default function EpListScreen() {
  const db = useSQLiteContext();
  const c = useColors();
  const { profile } = useAppState();
  const [eps, setEps] = useState<EmergencyProcedure[]>([]);
  const [reordering, setReordering] = useState(false);

  const load = useCallback(async () => {
    if (profile) setEps(await listEps(db, profile.id));
  }, [db, profile]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const move = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= eps.length) return;
    const next = [...eps];
    [next[index], next[target]] = [next[target], next[index]];
    setEps(next);
    await reorderEps(db, next.map((e) => e.id));
  };

  const confirmDelete = (ep: EmergencyProcedure) => {
    Alert.alert('Delete procedure?', `"${ep.title}" and its recording will be deleted. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          deleteRecording(await deleteEp(db, ep.id));
          await load();
        },
      },
    ]);
  };

  return (
    <Screen>
      <Button label="+ Add procedure" onPress={() => router.push('/eps/edit')} />
      {eps.length > 0 ? (
        <Button
          label={reordering ? 'Done' : 'Reorder / delete'}
          variant="secondary"
          onPress={() => setReordering((r) => !r)}
        />
      ) : null}

      {eps.length === 0 ? <Body muted>No procedures yet. Add your first one above.</Body> : null}

      {eps.map((ep, i) => (
        <View
          key={ep.id}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            borderBottomWidth: 1,
            borderColor: c.border,
            paddingVertical: spacing.sm,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Opens the procedure"
            disabled={reordering}
            onPress={() => router.push({ pathname: '/eps/[id]', params: { id: ep.id } })}
            style={{ flex: 1, minHeight: minTouch, justifyContent: 'center' }}
          >
            <Text style={{ fontSize: fontSize.button, color: c.text, fontWeight: '600' }}>
              {i + 1}. {ep.title}
            </Text>
            {ep.recordingFile ? <Text style={{ color: c.textMuted, fontSize: fontSize.label }}>🎙 Recorded</Text> : null}
          </Pressable>
          {reordering ? (
            <>
              <IconButton label="▲" accessibilityLabel={`Move ${ep.title} up`} disabled={i === 0} onPress={() => move(i, -1)} />
              <IconButton
                label="▼"
                accessibilityLabel={`Move ${ep.title} down`}
                disabled={i === eps.length - 1}
                onPress={() => move(i, 1)}
              />
              <IconButton label="🗑" accessibilityLabel={`Delete ${ep.title}`} onPress={() => confirmDelete(ep)} />
            </>
          ) : null}
        </View>
      ))}
    </Screen>
  );
}
