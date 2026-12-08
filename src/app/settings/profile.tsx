import { router } from 'expo-router';

import { ProfileForm } from '@/components/ProfileForm';
import { Screen } from '@/components/ui';
import { useAppState } from '@/state/AppState';

export default function ProfileSettingsScreen() {
  const { profile, saveProfile } = useAppState();
  return (
    <Screen>
      <ProfileForm
        initialAircraft={profile?.aircraft}
        initialGradingMode={profile?.gradingMode}
        submitLabel="Save"
        onSubmit={async (aircraft, mode) => {
          await saveProfile(aircraft, mode);
          router.back();
        }}
      />
    </Screen>
  );
}
