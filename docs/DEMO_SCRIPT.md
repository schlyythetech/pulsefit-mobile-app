# PulseFit — Capstone Demonstration Script (6–7 Minutes)

This script guides a structured, evidence-backed live or recorded presentation covering all 8 rubric criteria.

---

## 0:00 – 0:45 | Introduction & Architecture Overview
- **Show:** Installed EAS Preview APK running on Android physical phone + `README.md` ER diagram.
- **Say:**
  > "Hi, I'm presenting **PulseFit**, a full-stack mobile workout tracking application built with React Native, Expo SDK 58, TypeScript in strict mode, Expo Router, Zustand, and Supabase. Originally this started as a local demo app using mock data. For this capstone assessment, I audited it end-to-end, replaced mocked persistence with real Supabase Auth, PostgreSQL CRUD with Row Level Security, private Storage uploads, automated tests, performance optimizations, and an EAS cloud build running on my Android device."

---

## 0:45 – 2:30 | Live End-to-End App Walkthrough (Android Phone)
1. **Auth & Route Guard (0:45–1:15):**
   - Launch the app → lands directly on **Login** (auth guard blocks direct access to tabs).
   - Submit an invalid email / short password → point out live Zod validation errors.
   - Sign in with Test User A → lands on Home Dashboard.
   - Force-close and reopen the app → demonstrate **session persistence** (`persistSession: true` + `onAuthStateChange`).
2. **Active Workout & Full CRUD (1:15–2:00):**
   - Open **Workouts** tab → filter by category/difficulty → tap **Start** on a routine.
   - Log a completed set → show automatic **Rest Timer** modal (`+30s` / `Skip`).
   - Tap **Finish & Log Workout** → open **History** tab → verify the new session saved to Supabase `workout_sessions`.
   - Tap the **Edit** icon on the session → update notes → save.
   - Tap **Delete** on a test session → confirm removal.
3. **Progress, Weight Logs & Private Storage Avatar (2:00–2:30):**
   - Open **Progress** tab → tap **Log Weight** → save entry → show BMI recalculation and delete option.
   - Open **Profile** tab → toggle **Measurement Units** (`Metric ↔ Imperial`) and show instant unit conversion.
   - Tap the **Avatar** → select a photo from Android gallery → upload to private Supabase Storage (`avatars/{user_id}/avatar.jpg`) → show uploaded photo rendered via signed URL.

---

## 2:30 – 3:30 | Testing Strategy & Evidence
- **Show:** `docs/TEST_PLAN.md` and run `npm test` live (or show `docs/evidence/test-results.txt`).
- **Say:**
  > "I set up Jest with `jest-expo` and React Native Testing Library. We have **7 test suites and 43 passing tests** covering UI components, React Hook Form + Zod validation, RootLayout auth redirects, mocked Supabase repositories (including PostgREST/RLS errors), storage MIME/size guards, utility edge cases, and regression tests for every bug I fixed. All expected vs. actual results and my physical Android device checklist are documented in `docs/TEST_PLAN.md`."

---

## 3:30 – 4:30 | Debugging & Problem Resolution
- **Show:** `docs/DEBUG_LOG.md` and `git log --oneline`.
- **Highlight 4 Real Defects Across 4 Categories:**
  1. **Database (`DEF-01`):** Supabase writes silently failed due to camelCase vs. snake_case mismatch, missing `user_id`, and unchecked `{ error }` objects → fixed with strict `database.ts` row types and `mappers.ts` (`4d9c48e`).
  2. **Auth/Security (`DEF-02`):** App bypassed login into a hardcoded mock user and prefilled `password123` → fixed with `_layout.tsx` route guard and clean `authStore` (`edb7c1c`).
  3. **Functional (`DEF-03`):** BMI `29.9` fell through a boundary gap (`< 29.9` vs `>= 30`) and showed `Normal` instead of `Overweight` → fixed (`3404c90`) and covered by regression test.
  4. **UI (`DEF-04`):** `{...rest}` in `Input.tsx` overwrote `onBlur`, sticking the focus ring active under React Hook Form → fixed by composing `onFocus`/`onBlur` (`ee4971f`).

---

## 4:30 – 5:30 | Security & Access Control Verification
- **Show:** `docs/SECURITY_VERIFICATION.md`, `docs/evidence/secret-scan.txt`, and `docs/evidence/rls-verification.txt`.
- **Say:**
  > "Security was verified at three levels:
  > 1. **Secrets & Git:** `.gitignore` blocks `.env`, only the public `anon` key is used on the client, and our scan across both code and full Git history returned zero secrets.
  > 2. **PostgreSQL RLS:** Enabled on all 6 tables with explicit `SELECT/INSERT/UPDATE/DELETE` policies scoped to `auth.uid()`.
  > 3. **Multi-User & Storage Proof:** Running `npm run verify:rls` proves that `anon` is denied, User A can manage only their own rows and `avatars/{userA}/`, and User A is blocked from reading, modifying, deleting, or uploading to User B's rows or storage folder."

---

## 5:30 – 6:15 | Performance Optimization (Before vs. After)
- **Show:** `docs/PERFORMANCE.md` and `docs/evidence/perf-before.txt` vs. `perf-after.txt`.
- **Say:**
  > "Using React `<Profiler>` before optimizing, I caught a major render storm: every 1-second tick of the workout/rest timer caused **14 extra renders** on `WorkoutsScreen` and **11 extra renders** on `WorkoutCard` because components subscribed to the whole Zustand store. After switching to granular selectors, wrapping cards in `React.memo`, and tuning `FlatList`, extra renders dropped from **14 → 0** and **11 → 0** (-100%). I also refactored weekly activity aggregation from `O(7N)` to `O(N)` (**229 ms → 46 ms**, 5× faster), replaced `select('*')` with explicit columns + `.range()` pagination, and added 3 composite PostgreSQL indexes."

---

## 6:15 – 7:00 | Production Config, EAS Deployment, Limitations & Next Steps
- **Show:** `app.json`, `eas.json`, `docs/DEPLOYMENT.md`, and GitHub repo branches/commits.
- **Say:**
  > "For production readiness, `app.json` defines the bundle identifier/package name (`com.pulsefit.app`), icons, splash screen, native plugins, and `runtimeVersion: appVersion`. `eas.json` separates `development`, `preview` (APK), and `production` (AAB with remote auto-increment). Environment variables are managed via EAS env vars rather than committed files. The release path uses `eas build --profile production`, `eas submit` to Google Play / App Store Connect (with Play App Signing, Data Safety form, and privacy policy), and `eas update` for fast JS-only OTA patches."
  > "Finally, remaining limitations are an offline write-sync queue and migrating the local exercise catalog to remote Supabase rows—both planned as next steps for v1.1. Thank you!"
