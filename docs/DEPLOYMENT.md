# PulseFit — Production Configuration & EAS Deployment Guide

## 1. Production App Configuration Overview

| Setting | Value | File |
|---|---|---|
| **App Name / Slug / Scheme** | `PulseFit` / `fitness-workout-app` / `fitnessapp` | `app.json` |
| **App Version** | `1.0.0` (Android `versionCode: 1`, iOS `buildNumber: "1"`) | `app.json` |
| **Android Package Name** | `com.pulsefit.app` | `app.json` |
| **iOS Bundle Identifier** | `com.pulsefit.app` | `app.json` |
| **Icon & Adaptive Icon** | `./assets/icon.png` + foreground/background/monochrome layers | `app.json` |
| **Splash Screen** | `./assets/splash-icon.png` on `#0A0A0C` dark backdrop | `app.json` |
| **OTA Runtime Version** | `{ "policy": "appVersion" }` | `app.json` |
| **Config Plugins** | `expo-router`, `expo-secure-store`, `expo-splash-screen`, `expo-notifications`, `expo-image-picker` | `app.json` |

---

## 2. EAS Build Profiles (`eas.json`)

| Profile | Purpose | Distribution | Android Output | Channel / Environment |
|---|---|---|---|---|
| **`development`** | Internal dev build with native modules (`expo-dev-client`) | Internal | `.apk` | `development` |
| **`preview`** | QA / capstone demo build installable directly on Android phones | Internal | `.apk` | `preview` |
| **`production`** | Store-ready signed release with auto-incremented version codes | Store | `.aab` (App Bundle) | `production` |

Environment variables are **never committed** in `eas.json` or `.env`. They are injected at cloud build time via **EAS Environment Variables** (`eas env:create`), using only the public Supabase URL and public `anon` key.

---

## 3. Exact Commands to Produce & Install Your EAS Build (Android Phone)

Run these commands from the project root in PowerShell after creating your Supabase project:

### Step 1 — Authenticate & Link Project with Expo
```powershell
npx eas-cli@latest login
npx eas-cli@latest init
```
*(Accept creating/linking the EAS project; this adds `extra.eas.projectId` to `app.json`.)*

### Step 2 — Configure EAS Environment Variables (No Secrets in Git)
```powershell
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_URL --value "https://YOUR-PROJECT-ID.supabase.co" --environment preview --visibility plaintext
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "YOUR-PUBLIC-ANON-KEY" --environment preview --visibility plaintext

# Repeat for production when ready:
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_URL --value "https://YOUR-PROJECT-ID.supabase.co" --environment production --visibility plaintext
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "YOUR-PUBLIC-ANON-KEY" --environment production --visibility plaintext
```

### Step 3 — Build the Installable Preview APK
```powershell
npx eas-cli@latest build --profile preview --platform android
```
- When prompted to generate a new Android Keystore, select **Yes** (managed securely by EAS).
- When the build completes, Expo outputs a **Build Details URL** and a **QR code**.
- Scan the QR code on your Android physical phone, allow installation from the browser, install the `.apk`, and verify the app end-to-end.

---

## 4. Full Release Path (EAS Build → EAS Submit → EAS Update)

1. **EAS Build (`production` profile):**
   - Produces a signed Android App Bundle (`.aab`) and/or iOS archive (`.ipa`) in Expo's cloud infrastructure without requiring local Android Studio or Xcode.
   - `autoIncrement: true` with `appVersionSource: "remote"` ensures every store upload has a monotonically increasing `versionCode` / `buildNumber`.
2. **EAS Submit:**
   - Automates uploading signed binaries directly to Google Play Console (`npx eas-cli@latest submit --platform android --profile production`) and App Store Connect (`--platform ios`).
   - Google Play requires a Google Play Developer account (\$25 one-time fee), a service account JSON key for automated submission, Play App Signing, Data Safety disclosure (email, fitness metrics, profile photo), privacy policy URL, feature graphic (`1024×500`), and phone screenshots.
   - Apple App Store requires an Apple Developer Program membership (\$99/year), App Store Connect metadata, Privacy Nutrition Labels, and TestFlight review before public release.
3. **EAS Update (Over-The-Air Updates):**
   - Allows pushing JS/TS bug fixes and UI tweaks directly to installed apps without waiting for store review (`npx eas-cli@latest update --channel production --message "Fix workout summary formatting"`).
   - Because `runtimeVersion.policy` is set to `"appVersion"`, OTA updates only apply to binaries matching the same native runtime version, preventing native-module crashes. Any change adding new native packages requires a fresh `eas build`.

---

## 5. Build Evidence Record

- **EAS Project:** `@pinkish123/fitness-workout-app` (`9d2af728-60a7-4b3c-89ed-00d3a12533f3`)
- **EAS Build Profile:** `preview` (Android `.apk`, env vars loaded from EAS `preview` environment: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`)
- **Build #1 (Initial Preview — caught `DEF-07`):**
  - Build ID: `b03c59a0-9b1d-477e-887a-eb998eee3399` (`Succeeded`, Commit `d68a29e`, Fingerprint `2920feb`)
  - Dashboard: https://expo.dev/accounts/pinkish123/projects/fitness-workout-app/builds/b03c59a0-9b1d-477e-887a-eb998eee3399
  - Dashboard Screenshot: [`docs/evidence/eas-build-succeeded.png`](./evidence/eas-build-succeeded.png)
- **Build #2 (Latest Preview — includes `DEF-07` Android Safe-Area Fix):**
  - Build ID: `1ecd57e0-12d9-4cb3-bff7-4d8dc74386c7` (`Succeeded`, Commit `9af17e3`, Fingerprint `9aefd88c`, Finished Dec 9, 2026 9:55 AM)
  - Dashboard: https://expo.dev/accounts/pinkish123/projects/fitness-workout-app/builds/1ecd57e0-12d9-4cb3-bff7-4d8dc74386c7
  - Direct APK Download: https://expo.dev/artifacts/eas/2-eSutbldmvbgZA7IrzGzo24cNczts9Dhrypk3qW5w8.apk
- **Verified on Physical Device:** Physical Android device running EAS Preview Build #2 (`1ecd57e0`) — verified live Supabase sign-in, onboarding, Home, Profile, and fixed bottom tab bar above Android 3-button navigation.
- **Device Screenshots:**
  - Before `DEF-07` fix: [`device-home-before-fix.jpg`](./evidence/device-home-before-fix.jpg), [`device-profile-before-fix.jpg`](./evidence/device-profile-before-fix.jpg)
  - After `DEF-07` fix: [`device-home-after-fix.jpg`](./evidence/device-home-after-fix.jpg), [`device-profile-after-fix.jpg`](./evidence/device-profile-after-fix.jpg)
