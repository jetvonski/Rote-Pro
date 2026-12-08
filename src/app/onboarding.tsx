import { ProfileForm } from '@/components/ProfileForm';
import { Body, Screen, Title } from '@/components/ui';
import { useAppState } from '@/state/AppState';

export default function OnboardingScreen() {
  const { saveProfile } = useAppState();
  return (
    <Screen>
      <Title>Set up your aircraft</Title>
      <Body muted>You can change this later in Settings.</Body>
      {/* Saving the profile makes the navigation gate move on automatically. */}
      <ProfileForm submitLabel="Continue" onSubmit={saveProfile} />
    </Screen>
  );
}
