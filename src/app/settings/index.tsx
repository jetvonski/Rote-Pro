import { router } from 'expo-router';
import { Switch, Text, View } from 'react-native';

import { Body, Button, Card, Heading, Screen } from '@/components/ui';
import { GRADING_MODE_LABELS } from '@/db/types';
import { useDictation } from '@/speech/DictationProvider';
import { useAppState } from '@/state/AppState';
import { fontSize, spacing, useColors } from '@/theme';

const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : 'n/a');

export default function SettingsScreen() {
  const c = useColors();
  const { profile, cloudAiEnabled, cloudAiConsentAt, disableCloudAi, termsAcceptedAt, termsAcceptedVersion } =
    useAppState();
  const { availability } = useDictation();

  const onToggleCloud = async (next: boolean) => {
    if (next) {
      // Turning ON always goes through the consent screen.
      router.push('/settings/cloud-consent');
    } else {
      await disableCloudAi();
    }
  };

  return (
    <Screen>
      <Heading>Aircraft profile</Heading>
      <Card>
        <Body>{profile?.aircraft}</Body>
        {profile ? <Body muted>Grading: {GRADING_MODE_LABELS[profile.gradingMode].title}</Body> : null}
        <Button label="Change aircraft or grading" variant="secondary" onPress={() => router.push('/settings/profile')} />
      </Card>

      <Heading>Privacy</Heading>
      <Card>
        <Body>
          Everything you enter, record or dictate is stored only on this device. Nothing is uploaded.
        </Body>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56 }}>
          <Text style={{ flex: 1, fontSize: fontSize.button, fontWeight: '600', color: c.text }}>
            Enable cloud AI features
          </Text>
          <Switch
            accessibilityLabel="Enable cloud AI features"
            value={cloudAiEnabled}
            onValueChange={onToggleCloud}
          />
        </View>
        <Body muted>
          {cloudAiEnabled
            ? `On since ${fmtDate(cloudAiConsentAt)}. No cloud AI features exist yet, so nothing is sent. You can turn this off at any time.`
            : 'Off. Cloud AI features are not available yet.'}
        </Body>
      </Card>

      <Heading>Dictation</Heading>
      <Card>
        <Body>Dictation always runs on this device. Audio is never sent to a speech service.</Body>
        <Body muted>
          Status:{' '}
          {availability.status === 'available'
            ? 'Available'
            : availability.status === 'checking'
              ? 'Checking…'
              : availability.status === 'needs-model'
                ? 'English offline model not installed'
                : availability.reason}
        </Body>
        <Body muted>
          {"Note: the microphone key on the system keyboard is Apple's or Google's own dictation, not Rote Pro's, " +
            "and follows your phone's settings. Use the 🎙 buttons in Rote Pro for on-device dictation."}
        </Body>
      </Card>

      <Heading>Terms of Use</Heading>
      <Card>
        <Body muted>
          Accepted version {termsAcceptedVersion ?? 'n/a'} on {fmtDate(termsAcceptedAt)}
        </Body>
        <Button label="View terms" variant="secondary" onPress={() => router.push('/settings/terms')} />
      </Card>
    </Screen>
  );
}
