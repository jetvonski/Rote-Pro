import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';

import { RecordingPanel } from '@/components/RecordingPanel';
import { Body, Button, Card, Screen, Title } from '@/components/ui';
import { getEp, setEpRecording } from '@/db/epRepo';
import type { EmergencyProcedureWithSteps } from '@/db/types';
import { fontSize, spacing, useColors } from '@/theme';

export default function EpDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const c = useColors();
  const [ep, setEp] = useState<EmergencyProcedureWithSteps | null | undefined>(undefined);

  const load = useCallback(async () => {
    setEp(await getEp(db, id));
  }, [db, id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (ep === undefined) return <Screen><Body>Loading…</Body></Screen>;
  if (ep === null) return <Screen><Body>This procedure no longer exists.</Body></Screen>;

  return (
    <Screen>
      <Stack.Screen options={{ title: ep.title }} />
      <Title>{ep.title}</Title>
      <Card>
        {ep.steps.map((s, i) => (
          <View key={s.id} style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Text style={{ fontSize: fontSize.button, fontWeight: '700', color: c.text, minWidth: 28 }}>{i + 1}.</Text>
            <Text style={{ fontSize: fontSize.button, color: c.text, flex: 1, lineHeight: 28 }}>{s.text}</Text>
          </View>
        ))}
      </Card>

      <RecordingPanel
        owner={{ kind: 'ep', id: ep.id }}
        file={ep.recordingFile}
        title={ep.title}
        onChange={async (file) => {
          await setEpRecording(db, ep.id, file);
          await load();
        }}
      />

      <Button
        label="Edit procedure"
        variant="secondary"
        onPress={() => router.push({ pathname: '/eps/edit', params: { id: ep.id } })}
      />
    </Screen>
  );
}
