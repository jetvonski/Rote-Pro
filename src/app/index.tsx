import { router } from 'expo-router';

import { Body, Button, Notice, Screen, Title } from '@/components/ui';
import { GRADING_MODE_LABELS } from '@/db/types';
import { useAppState } from '@/state/AppState';

export default function HomeScreen() {
  const { profile } = useAppState();
  return (
    <Screen>
      <Title>{profile?.aircraft}</Title>
      {profile ? <Body muted>Grading: {GRADING_MODE_LABELS[profile.gradingMode].title}</Body> : null}
      <Notice>Study aid only. Always follow your official manuals, checklists and training.</Notice>
      <Button label="Emergency Procedures" onPress={() => router.push('/eps')} />
      <Button label="Limitations" onPress={() => router.push('/limits')} />
      <Button label="Settings" variant="secondary" onPress={() => router.push('/settings')} />
    </Screen>
  );
}
