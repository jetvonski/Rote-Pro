import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { RecordingPanel } from '@/components/RecordingPanel';
import { Body, Button, Card, Screen, Title } from '@/components/ui';
import { getLimitation, setLimitationRecording } from '@/db/limitationRepo';
import type { Limitation } from '@/db/types';

export default function LimitationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const [item, setItem] = useState<Limitation | null | undefined>(undefined);

  const load = useCallback(async () => {
    setItem(await getLimitation(db, id));
  }, [db, id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (item === undefined) return <Screen><Body>Loading…</Body></Screen>;
  if (item === null) return <Screen><Body>This limitation no longer exists.</Body></Screen>;

  return (
    <Screen>
      <Card>
        <Body muted>{item.name}</Body>
        <Title>{item.value}</Title>
      </Card>

      <RecordingPanel
        owner={{ kind: 'limitation', id: item.id }}
        file={item.recordingFile}
        title={`${item.name}: ${item.value}`}
        onChange={async (file) => {
          await setLimitationRecording(db, item.id, file);
          await load();
        }}
      />

      <Button
        label="Edit limitation"
        variant="secondary"
        onPress={() => router.push({ pathname: '/limits/edit', params: { id: item.id } })}
      />
    </Screen>
  );
}
