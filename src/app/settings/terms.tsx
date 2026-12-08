import { Body, Card, Screen, Title } from '@/components/ui';
import { TERMS_SUMMARY, TERMS_TEXT, TERMS_TITLE, TERMS_VERSION } from '@/legal/terms';

/** Read-only view of the terms the user already accepted. */
export default function TermsReviewScreen() {
  return (
    <Screen>
      <Title>{TERMS_TITLE}</Title>
      <Body muted>Version {TERMS_VERSION}</Body>
      <Card>
        {TERMS_SUMMARY.map((line) => (
          <Body key={line}>• {line}</Body>
        ))}
      </Card>
      <Body>{TERMS_TEXT}</Body>
    </Screen>
  );
}
