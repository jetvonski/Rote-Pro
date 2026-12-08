import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DATABASE_NAME, migrateDatabase } from '@/db/schema';
import { DictationProvider } from '@/speech/DictationProvider';
import { AppStateProvider, useAppState } from '@/state/AppState';
import { fontSize, useColors } from '@/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDatabase}>
        <AppStateProvider>
          <DictationProvider>
            <StatusBar style="auto" />
            <GatedStack />
          </DictationProvider>
        </AppStateProvider>
      </SQLiteProvider>
    </SafeAreaProvider>
  );
}

/**
 * Launch order is enforced here, not in individual screens:
 *   1. Terms of use (until the CURRENT terms version is accepted)
 *   2. Onboarding (until an aircraft profile exists)
 *   3. The app
 */
function GatedStack() {
  const { loaded, termsAccepted, profile } = useAppState();
  const c = useColors();
  if (!loaded) return null;

  const ready = termsAccepted && !!profile;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: c.background },
        headerTintColor: c.primary,
        headerTitleStyle: { color: c.text, fontSize: fontSize.heading - 2 },
        contentStyle: { backgroundColor: c.background },
      }}
    >
      <Stack.Protected guard={!termsAccepted} redirectTo="/">
        <Stack.Screen name="terms" options={{ title: 'Terms of Use', gestureEnabled: false, headerBackVisible: false }} />
      </Stack.Protected>

      <Stack.Protected guard={termsAccepted && !profile} redirectTo={termsAccepted ? '/' : '/terms'}>
        <Stack.Screen name="onboarding" options={{ title: 'Your aircraft', gestureEnabled: false, headerBackVisible: false }} />
      </Stack.Protected>

      <Stack.Protected guard={ready} redirectTo={termsAccepted ? '/onboarding' : '/terms'}>
        <Stack.Screen name="index" options={{ title: 'Rote Pro' }} />
        <Stack.Screen name="eps/index" options={{ title: 'Emergency Procedures' }} />
        <Stack.Screen name="eps/edit" options={{ title: 'Edit Procedure', presentation: 'modal' }} />
        <Stack.Screen name="eps/[id]" options={{ title: 'Procedure' }} />
        <Stack.Screen name="limits/index" options={{ title: 'Limitations' }} />
        <Stack.Screen name="limits/edit" options={{ title: 'Edit Limitation', presentation: 'modal' }} />
        <Stack.Screen name="limits/[id]" options={{ title: 'Limitation' }} />
        <Stack.Screen name="settings/index" options={{ title: 'Settings' }} />
        <Stack.Screen name="settings/profile" options={{ title: 'Aircraft profile' }} />
        <Stack.Screen name="settings/terms" options={{ title: 'Terms of Use' }} />
        <Stack.Screen
          name="settings/cloud-consent"
          options={{ title: 'Cloud AI consent', presentation: 'modal', gestureEnabled: false }}
        />
      </Stack.Protected>
    </Stack>
  );
}
