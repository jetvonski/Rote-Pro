import { useState } from 'react';
import { Alert } from 'react-native';

import { Body, Button, Card, Checkbox, Heading, Notice, Screen, Title } from '@/components/ui';
import { TERMS_SUMMARY, TERMS_TEXT, TERMS_TITLE, TERMS_VERSION } from '@/legal/terms';
import { useAppState } from '@/state/AppState';

/** First-launch gate. Nothing else in the app is reachable until this is accepted. */
export default function TermsScreen() {
  const { acceptTerms, termsAcceptedVersion } = useAppState();
  const [agreed, setAgreed] = useState(false);
  const [saving, setSaving] = useState(false);

  const onAccept = async () => {
    setSaving(true);
    try {
      await acceptTerms();
      // The navigation gate in _layout.tsx moves on automatically.
    } catch (e) {
      Alert.alert('Could not save', String(e));
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Title>{TERMS_TITLE}</Title>
      {termsAcceptedVersion ? (
        <Notice>The terms have changed since you last accepted them. Please review and accept the new version.</Notice>
      ) : null}
      <Card>
        {TERMS_SUMMARY.map((line) => (
          <Body key={line}>• {line}</Body>
        ))}
      </Card>
      <Heading>Full terms</Heading>
      <Body muted>Version {TERMS_VERSION}</Body>
      <Body>{TERMS_TEXT}</Body>
      <Checkbox
        checked={agreed}
        onChange={setAgreed}
        label="I have read and agree to the Terms of Use. I understand this app is a study aid only and that I must always follow my official manuals and training."
      />
      <Button label="Accept and continue" onPress={onAccept} disabled={!agreed || saving} />
      <Body muted>You must accept these terms to use Rote Pro.</Body>
    </Screen>
  );
}
