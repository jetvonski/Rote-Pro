import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import {
  SettingKeys,
  acceptTerms as dbAcceptTerms,
  disableCloudAi as dbDisableCloudAi,
  enableCloudAi as dbEnableCloudAi,
  getActiveProfile,
  getSetting,
  saveActiveProfile,
} from '@/db/settingsRepo';
import type { AircraftProfile, GradingMode } from '@/db/types';
import { CLOUD_CONSENT_VERSION } from '@/legal/cloudConsent';
import { TERMS_VERSION } from '@/legal/terms';

type AppState = {
  loaded: boolean;
  termsAcceptedVersion: string | null;
  termsAcceptedAt: string | null;
  /** True only if the user accepted the CURRENT terms version. */
  termsAccepted: boolean;
  profile: AircraftProfile | null;
  /** Off by default. Has no effect yet: cloud AI features are not built. */
  cloudAiEnabled: boolean;
  cloudAiConsentAt: string | null;
  acceptTerms: () => Promise<void>;
  saveProfile: (aircraft: string, gradingMode: GradingMode) => Promise<void>;
  enableCloudAi: () => Promise<void>;
  disableCloudAi: () => Promise<void>;
};

const AppStateContext = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [loaded, setLoaded] = useState(false);
  const [termsAcceptedVersion, setTermsAcceptedVersion] = useState<string | null>(null);
  const [termsAcceptedAt, setTermsAcceptedAt] = useState<string | null>(null);
  const [profile, setProfile] = useState<AircraftProfile | null>(null);
  const [cloudAiEnabled, setCloudAiEnabled] = useState(false);
  const [cloudAiConsentAt, setCloudAiConsentAt] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setTermsAcceptedVersion(await getSetting(db, SettingKeys.termsAcceptedVersion));
      setTermsAcceptedAt(await getSetting(db, SettingKeys.termsAcceptedAt));
      setProfile(await getActiveProfile(db));
      // Anything other than the exact string 'true' counts as off.
      setCloudAiEnabled((await getSetting(db, SettingKeys.cloudAiEnabled)) === 'true');
      setCloudAiConsentAt(await getSetting(db, SettingKeys.cloudAiConsentAt));
      setLoaded(true);
    })();
  }, [db]);

  const acceptTerms = useCallback(async () => {
    const at = await dbAcceptTerms(db, TERMS_VERSION);
    setTermsAcceptedVersion(TERMS_VERSION);
    setTermsAcceptedAt(at);
  }, [db]);

  const saveProfile = useCallback(
    async (aircraft: string, gradingMode: GradingMode) => {
      setProfile(await saveActiveProfile(db, aircraft, gradingMode));
    },
    [db],
  );

  const enableCloudAi = useCallback(async () => {
    const at = await dbEnableCloudAi(db, CLOUD_CONSENT_VERSION);
    setCloudAiEnabled(true);
    setCloudAiConsentAt(at);
  }, [db]);

  const disableCloudAi = useCallback(async () => {
    await dbDisableCloudAi(db, CLOUD_CONSENT_VERSION);
    setCloudAiEnabled(false);
  }, [db]);

  const value = useMemo<AppState>(
    () => ({
      loaded,
      termsAcceptedVersion,
      termsAcceptedAt,
      termsAccepted: termsAcceptedVersion === TERMS_VERSION,
      profile,
      cloudAiEnabled,
      cloudAiConsentAt,
      acceptTerms,
      saveProfile,
      enableCloudAi,
      disableCloudAi,
    }),
    [
      loaded,
      termsAcceptedVersion,
      termsAcceptedAt,
      profile,
      cloudAiEnabled,
      cloudAiConsentAt,
      acceptTerms,
      saveProfile,
      enableCloudAi,
      disableCloudAi,
    ],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppState {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
