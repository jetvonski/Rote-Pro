import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
  type ExpoSpeechRecognitionErrorCode,
} from 'expo-speech-recognition';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

/**
 * PRIVACY RULE: dictation must never send audio off the device.
 *
 * In this version we require on-device recognition ALWAYS, regardless of the
 * "Enable cloud AI features" setting. The cloud consent covers "an online AI
 * service", not Apple's or Google's speech servers, so we do not quietly widen
 * it. If on-device recognition is not available, dictation is disabled and the
 * user types instead; we never fall back to network recognition.
 *
 * Platform facts (checked against expo-speech-recognition's source):
 * - iOS: with requiresOnDeviceRecognition, start() fails with "not-allowed"
 *   instead of falling back to the network.
 * - Android 13+ (API 33): uses SpeechRecognizer.createOnDeviceSpeechRecognizer.
 * - Android 12 and lower: the library would use the default recognizer with
 *   only an "prefer offline" hint, which is NOT a guarantee. So dictation is
 *   disabled there.
 */
export const REQUIRE_ON_DEVICE_RECOGNITION = true;

/** Aviation English. Change here if you need other languages. */
export const DICTATION_LOCALE = 'en-US';

export type DictationAvailability =
  | { status: 'checking' }
  | { status: 'available' }
  /** Android: on-device engine exists but the language model is not downloaded. */
  | { status: 'needs-model' }
  | { status: 'unavailable'; reason: string };

type Session = {
  key: string;
  onTranscript: (text: string, isFinal: boolean) => void;
};

type DictationContextValue = {
  availability: DictationAvailability;
  /** Key of the field currently dictating, or null. */
  activeKey: string | null;
  /** Most recent error, and the key of the field it belongs to. */
  lastError: { key: string | null; message: string } | null;
  start: (key: string, onTranscript: Session['onTranscript']) => Promise<void>;
  stop: () => void;
  downloadModel: () => Promise<void>;
  recheck: () => Promise<void>;
};

const DictationContext = createContext<DictationContextValue | null>(null);

async function checkAvailability(): Promise<DictationAvailability> {
  if (Platform.OS === 'web') {
    return { status: 'unavailable', reason: 'Dictation is not supported on web.' };
  }
  try {
    if (Platform.OS === 'android' && Number(Platform.Version) < 33) {
      return {
        status: 'unavailable',
        reason: 'On-device speech recognition needs Android 13 or newer. Please type instead.',
      };
    }
    if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
      return {
        status: 'unavailable',
        reason:
          Platform.OS === 'ios'
            ? 'Speech recognition is turned off. Enable Siri & Dictation in iOS Settings, or type instead.'
            : 'No speech recognition service is available on this device. Please type instead.',
      };
    }
    if (!ExpoSpeechRecognitionModule.supportsOnDeviceRecognition()) {
      return {
        status: 'unavailable',
        reason: 'This device does not support on-device speech recognition. Please type instead.',
      };
    }
    if (Platform.OS === 'android') {
      try {
        const { installedLocales } = await ExpoSpeechRecognitionModule.getSupportedLocales({});
        const wanted = DICTATION_LOCALE.toLowerCase().replace('_', '-');
        const installed = installedLocales.some((l) => l.toLowerCase().replace('_', '-') === wanted);
        if (!installed) return { status: 'needs-model' };
      } catch {
        // Could not list locales. Allow a try: if the model is missing,
        // start() fails on-device; it does not fall back to the network.
      }
    }
    return { status: 'available' };
  } catch (e) {
    return { status: 'unavailable', reason: `Speech recognition unavailable: ${String(e)}` };
  }
}

function describeError(code: ExpoSpeechRecognitionErrorCode, message: string): string | null {
  switch (code) {
    case 'aborted':
      return null;
    case 'no-speech':
    case 'speech-timeout':
      return 'No speech heard. Tap the microphone and try again.';
    case 'not-allowed':
      return 'Microphone permission was denied, or on-device recognition is not available for English on this device. You can type instead.';
    case 'language-not-supported':
      return 'The English on-device speech model is not installed.';
    case 'network':
      // Should not happen with on-device recognition. Surface it rather than hide it.
      return 'Speech recognition reported a network error. Dictation is on-device only, so please type instead.';
    default:
      return `Dictation error (${code}): ${message}`;
  }
}

export function DictationProvider({ children }: { children: ReactNode }) {
  const [availability, setAvailability] = useState<DictationAvailability>({ status: 'checking' });
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [lastError, setLastError] = useState<DictationContextValue['lastError']>(null);
  const session = useRef<Session | null>(null);

  const recheck = useCallback(async () => {
    setAvailability(await checkAvailability());
  }, []);

  useEffect(() => {
    let cancelled = false;
    checkAvailability().then((a) => {
      if (!cancelled) setAvailability(a);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useSpeechRecognitionEvent('result', (event) => {
    const text = event.results[0]?.transcript ?? '';
    session.current?.onTranscript(text, event.isFinal);
  });

  useSpeechRecognitionEvent('end', () => {
    session.current = null;
    setActiveKey(null);
  });

  useSpeechRecognitionEvent('error', (event) => {
    const message = describeError(event.error, event.message);
    setLastError(message ? { key: session.current?.key ?? null, message } : null);
    if (event.error === 'language-not-supported' && Platform.OS === 'android') {
      setAvailability({ status: 'needs-model' });
    }
    session.current = null;
    setActiveKey(null);
  });

  const stop = useCallback(() => {
    ExpoSpeechRecognitionModule.stop();
  }, []);

  const start = useCallback<DictationContextValue['start']>(
    async (key, onTranscript) => {
      setLastError(null);
      if (availability.status !== 'available') return;
      if (session.current) {
        // Only one dictation at a time; stop the other field first.
        ExpoSpeechRecognitionModule.abort();
      }
      const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!perm.granted) {
        setLastError({ key, message: 'Microphone or speech recognition permission was denied. You can allow it in Settings.' });
        return;
      }
      session.current = { key, onTranscript };
      setActiveKey(key);
      ExpoSpeechRecognitionModule.start({
        lang: DICTATION_LOCALE,
        interimResults: true,
        continuous: false,
        addsPunctuation: false,
        requiresOnDeviceRecognition: REQUIRE_ON_DEVICE_RECOGNITION,
        // Common aviation words improve accuracy where the engine supports hints.
        contextualStrings: [
          'throttle', 'idle', 'mixture', 'boost pump', 'fuel shutoff', 'condition lever',
          'PCL', 'firewall shutoff', 'land as soon as possible', 'land as soon as practical',
        ],
      });
    },
    [availability.status],
  );

  const downloadModel = useCallback(async () => {
    if (Platform.OS !== 'android') return;
    try {
      const res = await ExpoSpeechRecognitionModule.androidTriggerOfflineModelDownload({ locale: DICTATION_LOCALE });
      if (res.status === 'download_success') await recheck();
      else setLastError({ key: null, message: 'Download started. Try dictation again when it finishes.' });
    } catch (e) {
      setLastError({ key: null, message: `Could not download the speech model: ${String(e)}` });
    }
  }, [recheck]);

  const value = useMemo(
    () => ({ availability, activeKey, lastError, start, stop, downloadModel, recheck }),
    [availability, activeKey, lastError, start, stop, downloadModel, recheck],
  );

  return <DictationContext.Provider value={value}>{children}</DictationContext.Provider>;
}

export function useDictation(): DictationContextValue {
  const ctx = useContext(DictationContext);
  if (!ctx) throw new Error('useDictation must be used inside DictationProvider');
  return ctx;
}
