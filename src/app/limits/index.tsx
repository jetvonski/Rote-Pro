import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { deleteRecording } from '@/audio/recordings';
import { Body, Button, IconButton, Screen } from '@/components/ui';
import { deleteLimitation, listLimitations } from '@/db/limitationRepo';
import type { Limitation } from '@/db/types';
import { useAppState } from '@/state/AppState';
import { fontSize, minTouch, spacing, useColors } from '@/theme';

export default function LimitationListScreen() {
  const db = useSQLiteContext();
  const c = useColors();
  const { profile } = useAppState();
  const [items, setItems] = useState<Limitation[]>([]);

  const load = useCallback(async () => {
    if (profile) setItems(await listLimitations(db, profile.id));
  }, [db, profile]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const confirmDelete = (item: Limitation) => {
    Alert.alert('Delete limitation?', `"${item.name}" and its recording will be deleted. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          deleteRecording(await deleteLimitation(db, item.id));
          await load();
        },
      },
    ]);
  };

  return (
    <Screen>
      <Button label="+ Add limitation" onPress={() => router.push('/limits/edit')} />
      {items.length === 0 ? <Body muted>No limitations yet. Add your first one above.</Body> : null}
      {items.map((item) => (
        <View
          key={item.id}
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
            accessibilityLabel={`${item.name}: ${item.value}`}
            onPress={() => router.push({ pathname: '/limits/[id]', params: { id: item.id } })}
            style={{ flex: 1, minHeight: minTouch, justifyContent: 'center' }}
          >
            <Text style={{ fontSize: fontSize.body, color: c.textMuted }}>{item.name}</Text>
            <Text style={{ fontSize: fontSize.button, color: c.text, fontWeight: '700' }}>{item.value}</Text>
            {item.recordingFile ? <Text style={{ color: c.textMuted, fontSize: fontSize.label }}>🎙 Recorded</Text> : null}
          </Pressable>
          <IconButton label="🗑" accessibilityLabel={`Delete ${item.name}`} onPress={() => confirmDelete(item)} />
        </View>
      ))}
    </Screen>
  );
}
