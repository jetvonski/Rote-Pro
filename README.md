# Rote Pro

A study aid that helps pilots memorize emergency procedures (EPs) and aircraft limitations.
**Study aid only. Not an approved source of procedures.**

Built with Expo SDK 58, React Native, TypeScript and Expo Router.

## Folder structure

```
src/
  app/                  Screens. Every file is a route (Expo Router).
    _layout.tsx         Providers + the launch gate: Terms → Onboarding → App
    terms.tsx           First-launch Terms of Use (must accept)
    onboarding.tsx      Aircraft + grading style
    index.tsx           Home
    eps/                EP list (reorder/delete), editor, detail (+recording)
    limits/             Limitation list, editor, detail (+recording)
    settings/           Settings, profile, terms review, cloud AI consent
  components/           Reusable UI (buttons, fields, dictation field, recording panel)
  db/                   SQLite schema/migrations and data-access functions
  legal/                PLACEHOLDER legal text + version numbers (lawyer replaces)
  speech/               On-device-only dictation
  audio/                Recording files and audio-session setup
  state/                App-wide state (terms, profile, cloud setting)
  theme.ts              Colors, sizes, spacing
app.json                App name, bundle IDs, permissions text, native plugins
eas.json                Cloud build profiles (EAS)
```

## Privacy design

- All content is stored only on the device: SQLite database plus audio files in the app's private Documents folder.
- **No network calls** are made by app code.
- **Dictation is on-device only, always.** If the phone can't do on-device recognition, dictation is disabled and you type instead. It never falls back to Apple/Google servers.
  - iOS: needs a device/language that supports on-device recognition (Siri & Dictation enabled).
  - Android: needs Android 13+ and the offline English model (the app offers to download it). Android 12 and older can't guarantee on-device recognition, so dictation is off there.
- "Enable cloud AI features" is off by default. Turning it on requires the consent screen every time. Turning it off is instant. It does nothing else yet.
- Every terms acceptance and consent change is recorded with a timestamp and version in the `consent_log` table.
- Android: `allowBackup` is off, so app data is not copied to Google backups.

## Placeholders to replace before release

- `src/legal/terms.ts` and `src/legal/cloudConsent.ts`: legal text. Bump the `*_VERSION` constant when the text changes; users are asked to accept again.
- `app.json`: `com.CHANGEME.rotepro` bundle identifier / package name.
- App icon and splash (still the Expo template images).

## Running on an iPhone

Expo Go will **not** work: the app uses native modules (on-device speech recognition) that Expo Go doesn't include. You need a *development build*. Pick one:

### Option A: no Mac (EAS cloud build). Needs a paid Apple Developer account

1. Install Node.js 22 LTS (22.13 or newer) or 24 LTS on your computer, then in this folder: `npm install`
2. Set your own bundle ID in `app.json` (replace `CHANGEME`, e.g. `com.yourname.rotepro`).
3. `npx eas-cli@latest login` (free Expo account)
4. `npx eas-cli@latest device:create` → open the link on your iPhone to register it.
5. `npx eas-cli@latest build --profile development --platform ios`
6. When it finishes, open the install link/QR on the iPhone. On iOS 16+, turn on
   **Settings → Privacy & Security → Developer Mode** when prompted, then restart.
7. On your computer: `npx expo start`. Open the Rote Pro app on the iPhone (same Wi-Fi) and pick the server.

### Option B: Mac with Xcode. A free Apple ID works

1. Install Xcode and Node.js 22 LTS (22.13+) or 24 LTS, plug in the iPhone, `npm install`
2. Set your bundle ID in `app.json`.
3. `npx expo run:ios --device`
4. On the iPhone: **Settings → General → VPN & Device Management** → trust your developer certificate.
   With a free Apple ID the app stops launching after 7 days; re-run step 3.

After any change to `app.json` plugins or native packages, rebuild (step 5 / step 3). JavaScript-only changes reload instantly.

## Development commands

```
npm run typecheck     # TypeScript
npm run lint          # ESLint
npx expo start        # dev server (for an installed development build)
```

Note: `npx expo install` needs internet access to api.expo.dev to pick SDK-compatible versions.
