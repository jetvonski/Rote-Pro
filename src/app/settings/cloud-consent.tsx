import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { Body, Button, Checkbox, Heading, Screen, Title } from '@/components/ui';
import {
  CLOUD_CONSENT_ACKNOWLEDGEMENTS,
  CLOUD_CONSENT_TEXT,
  CLOUD_CONSENT_TITLE,
  CLOUD_CONSENT_VERSION,
} from '@/legal/cloudConsent';
import { useAppState } from '@/state/AppState';

/**
 * Separate consent screen. The setting only turns on if the user ticks every
 * acknowledgement and taps Enable. Cancel leaves it off.
 */
export default function CloudConsentScreen() {
  const { enableCloudAi } = useAppState();
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const allChecked = CLOUD_CONSENT_ACKNOWLEDGEMENTS.every((a) => checked[a.id]);

  const onEnable = async () => {
    setSaving(true);
    try {
      await enableCloudAi();
      router.back();
    } catch (e) {
      Alert.alert('Could not save', String(e));
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Title>{CLOUD_CONSENT_TITLE}</Title>
      <Body muted>Version {CLOUD_CONSENT_VERSION}</Body>
      <Body>{CLOUD_CONSENT_TEXT}</Body>
      <Heading>Please confirm each item</Heading>
      {CLOUD_CONSENT_ACKNOWLEDGEMENTS.map((a) => (
        <Checkbox
          key={a.id}
          label={a.text}
          checked={!!checked[a.id]}
          onChange={(v) => setChecked((prev) => ({ ...prev, [a.id]: v }))}
        />
      ))}
      <Button label="Enable cloud AI features" onPress={onEnable} disabled={!allChecked || saving} />
      <Button label="Cancel (keep off)" variant="secondary" onPress={() => router.back()} />
    </Screen>
  );
}
