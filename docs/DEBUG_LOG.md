# PulseFit — Debugging & Problem Resolution Log

This record documents **7 real defects** discovered in the PulseFit codebase (including **DEF-07**, caught during live physical-device testing on Android) across **5 distinct categories** (**Database**, **Authentication/Security**, **Functional**, **UI**, and **Performance**). Every entry includes the observed symptom, root cause, diagnostic tool/technique, fix with exact Git commit hash, and automated verification.

---

## Summary Table

| ID | Category | Area | Fix Commit | Status |
|---|---|---|---|---|
| **DEF-01** | Database / API | Supabase snake_case mismatch, missing `user_id`, silent errors | `4d9c48e`, `55df204` | Verified |
| **DEF-02** | Authentication / Security | Auth route bypass, auto-mock login, hardcoded `password123` | `edb7c1c` | Verified |
| **DEF-03** | Functional | BMI `29.9` boundary gap misclassified as `Normal` | `3404c90` | Verified |
| **DEF-04** | UI / Forms | `Input` `onBlur` prop override kept focus border stuck | `ee4971f` | Verified |
| **DEF-05** | Functional / UI | Metric/Imperial `preferredUnit` ignored across screens | `cb0714e` | Verified |
| **DEF-06** | Performance / Memory | Duplicate `Appearance.addChangeListener` subscription leak | `cb2629a` | Verified |
| **DEF-07** | UI / Device Layout | Android edge-to-edge 3-button nav bar overlapped bottom tabs | `623250f` | Verified |

---

## Detailed Defect Entries

### DEF-01 — Silent Supabase Write Failures & Column Mismatch
- **Category:** Database / API
- **Symptom:** Even when Supabase credentials were configured, profile upserts/updates and completed workout session inserts failed silently without persisting to PostgreSQL or notifying the user.
- **Root Cause:**
  1. `supabase/schema.sql` defined snake_case columns (`fitness_goal`, `workout_title`, `total_volume_kg`, `user_id`), whereas `src/store/authStore.ts` (lines 137, 192, 212) and `src/store/workoutStore.ts` (line 248) passed camelCase `UserProfile` / `WorkoutSession` objects directly.
  2. `workoutStore.finishWorkout()` omitted `user_id`, causing PostgreSQL RLS `WITH CHECK (auth.uid() = user_id)` to reject inserts.
  3. `@supabase/supabase-js` returns `{ data, error }` rather than throwing on PostgREST errors, and the stores only wrapped calls in `try/catch` without inspecting `error`.
- **Tool / Technique Used:** Cross-file schema inspection (`supabase/schema.sql` vs. `src/types/index.ts`, `src/store/authStore.ts`, `src/store/workoutStore.ts`) and TypeScript static analysis (`npx tsc --noEmit`).
- **Fix (Commits `4d9c48e`, `55df204`):**
  - Created strict snake_case row interfaces in `src/types/database.ts`.
  - Built pure bidirectional mappers in `src/services/mappers.ts` (`mapProfileRowToDomain`, `mapProfileUpdatesToRow`, `mapWorkoutSessionToInsertRow`, etc.) that inject `user_id`.
  - Created `src/services/workoutRepository.ts` and `src/services/fitnessRepository.ts` that explicitly inspect `{ data, error }` and throw descriptive errors on failure.
  - Updated `authStore`, `workoutStore`, and `fitnessStore` to surface errors in UI banners and revert failed optimistic updates.
- **Verification:** Passing unit tests in `src/__tests__/services/supabaseRepositories.test.ts` verifying snake_case mapping, `user_id` injection, and error throwing on mocked PostgREST/RLS failures (`docs/evidence/test-results.txt`).

---

### DEF-02 — Unauthenticated Route Bypass & Hardcoded Demo Password
- **Category:** Authentication / Security
- **Symptom:** Launching the app bypassed authentication completely and landed on the Home Dashboard signed in as mock user `Alex Mercer`. Additionally, `LoginScreen` pre-populated `password123` in state.
- **Root Cause:**
  1. `src/app/_layout.tsx` lacked a route protection guard checking `isAuthenticated` and `segments`.
  2. `src/store/authStore.ts` `initialize()` passed `INITIAL_USER_PROFILE` (which had `onboardingCompleted: true`) as the default value to `StorageService.get()`, auto-authenticating any fresh install.
  3. `src/app/(auth)/login.tsx` lines 42–45 hardcoded `email: 'alex.fitness@example.com'` and `password: 'password123'` in `useForm` `defaultValues`.
- **Tool / Technique Used:** Codebase security audit (`Select-String` secret/credential scan) and control-flow tracing across `src/app/_layout.tsx` and `src/store/authStore.ts`.
- **Fix (Commit `edb7c1c`):**
  - Added a `useSegments()` + `useAuthStore` route guard in `src/app/_layout.tsx` redirecting unauthenticated users to `/(auth)/login` and incomplete onboarding users to `/onboarding`.
  - Changed `authStore.initialize()` default fallback to `null` and subscribed to `supabase.auth.onAuthStateChange`.
  - Cleared hardcoded credentials from `login.tsx` (`defaultValues: { email: '', password: '' }`) and cleared cached user data on `logout()`.
- **Verification:** Passing navigation guard tests in `src/__tests__/navigation/rootLayoutGuard.test.tsx` and form tests in `src/__tests__/forms/authForms.test.tsx` (`docs/evidence/test-results.txt`).

---

### DEF-03 — BMI Boundary Gap Misclassifying `29.9` as `Normal`
- **Category:** Functional
- **Symptom:** A user with height `175 cm` and weight `91.6 kg` has a rounded BMI of `29.9`, which was displayed as `Normal` (green) instead of `Overweight` (amber).
- **Root Cause:** In `src/utils/calculations.ts` line 20, the condition checked `else if (bmi >= 25 && bmi < 29.9)` followed by `else if (bmi >= 30)`. Because `bmi` is rounded to 1 decimal place, exact value `29.9` matched neither `if` branch and fell through to the default `category = 'Normal'`.
- **Tool / Technique Used:** Boundary-value analysis of `src/utils/calculations.ts` and Jest unit testing.
- **Fix (Commit `3404c90`):** Changed the upper bound in `src/utils/calculations.ts` from `bmi < 29.9` to `bmi < 30`.
- **Verification:** Added regression test `DEF-03` in `src/__tests__/defects/defectRegressions.test.tsx` asserting `calculateBMI(91.6, 175)` returns `{ bmi: 29.9, category: 'Overweight', color: '#F59E0B' }` — PASS (`docs/evidence/test-results.txt`).

---

### DEF-04 — `Input` Focus Ring Stuck Active When Used with React Hook Form
- **Category:** UI / Forms
- **Symptom:** On Login and Register screens, after focusing an input field and moving to another field, the neon focus border remained stuck in the active color instead of reverting to the default border color.
- **Root Cause:** In `src/components/ui/Input.tsx` lines 59–62, `<TextInput>` declared `onFocus={() => setIsFocused(true)}` and `onBlur={() => setIsFocused(false)}` *before* `{...rest}`. When `react-hook-form` `<Controller>` passed its own `onBlur` prop inside `rest`, it overwrote the internal `onBlur` handler completely.
- **Tool / Technique Used:** Component prop-spread audit and React Native Testing Library `fireEvent(input, 'focus'/'blur')` style assertion.
- **Fix (Commit `ee4971f`):** Destructured `onFocus` and `onBlur` from `InputProps` before `{...rest}` and composed them so both internal focus state and external callbacks execute reliably.
- **Verification:** Added regression test `DEF-04` in `src/__tests__/defects/defectRegressions.test.tsx` verifying both `externalOnBlur` invocation and `borderColor` reverting from `DarkColors.primary` to `DarkColors.border` — PASS (`docs/evidence/test-results.txt`).

---

### DEF-05 — User Measurement Unit Preference (`metric`/`imperial`) Ignored Across Screens
- **Category:** Functional / UI
- **Symptom:** Switching Measurement Units from Metric (`kg, cm`) to Imperial (`lbs, ft`) in Profile Settings updated the profile state, but Progress, Profile Body Stats, and Workout History still displayed all weights and volumes in `kg`.
- **Root Cause:** `formatWeight(val, unit)` and `formatVolume(val, unit)` in `src/utils/formatters.ts` default `unit` to `'metric'`, and `src/app/(tabs)/progress.tsx`, `src/app/(tabs)/profile.tsx`, and `src/app/(tabs)/history.tsx` invoked them without passing `user?.preferredUnit`.
- **Tool / Technique Used:** Cross-screen usage audit of `formatWeight` / `formatVolume` and component rendering tests.
- **Fix (Commit `cb0714e`):** Passed `user?.preferredUnit ?? 'metric'` into all `formatWeight` and `formatVolume` calls in `progress.tsx`, `profile.tsx`, and `history.tsx` (including expanded set weight rows).
- **Verification:** Added regression test `DEF-05` in `src/__tests__/defects/defectRegressions.test.tsx` rendering `ProgressScreen` with `preferredUnit: 'imperial'` and asserting `80 kg` / `85 kg` render as `176.4 lbs` and `187.4 lbs` — PASS (`docs/evidence/test-results.txt`).

---

### DEF-06 — Duplicate `Appearance.addChangeListener` Memory Leak
- **Category:** Performance / Memory
- **Symptom:** Calling `useThemeStore.getState().initializeTheme()` more than once (e.g., Fast Refresh, layout remount, or repeated test runs) attached additional native `Appearance` listeners without removing prior ones, causing redundant theme re-computations on every OS theme change.
- **Root Cause:** `src/store/themeStore.ts` line 61 called `Appearance.addChangeListener(...)` unconditionally on every invocation of `initializeTheme()` without storing or checking an existing subscription handle.
- **Tool / Technique Used:** Static review of side effects in Zustand stores and Jest `jest.spyOn(Appearance, 'addChangeListener')`.
- **Fix (Commit `cb2629a`):** Stored a module-scoped `appearanceListenerSubscription` handle and guarded registration with `if (!appearanceListenerSubscription)`.
- **Verification:** Added regression test `DEF-06` in `src/__tests__/defects/defectRegressions.test.tsx` confirming `Appearance.addChangeListener` is invoked at most once across repeated `initializeTheme()` calls — PASS (`docs/evidence/test-results.txt`).

---

### DEF-07 — Android Edge-to-Edge 3-Button System Navigation Bar Overlapping Bottom Tab Bar
- **Category:** UI / Physical Device Layout
- **Symptom:** On a physical Android device running the EAS Preview APK (`b03c59a0`), the Android 3-button system navigation bar (`Recents`, `Home`, `Back`) rendered directly on top of the `Workouts`, `Progress`, and `History` bottom tabs, blocking user taps (see [`docs/evidence/device-home-before-fix.jpg`](./evidence/device-home-before-fix.jpg) and [`docs/evidence/device-profile-before-fix.jpg`](./evidence/device-profile-before-fix.jpg)).
- **Root Cause:** Expo SDK 58 / Android 15 enables edge-to-edge display by default, meaning app content extends behind the system navigation bar unless safe-area insets are applied. `src/app/(tabs)/_layout.tsx` hardcoded `height: Platform.OS === 'ios' ? 88 : 64` and `paddingBottom: Platform.OS === 'ios' ? 28 : 8` without reading `useSafeAreaInsets().bottom`. Floating bottom CTA bars in `src/app/workout/[id].tsx` and `src/app/onboarding/index.tsx` had the same omission.
- **Tool / Technique Used:** Physical Android device testing of the EAS Preview APK (`b03c59a0`), device screenshot inspection, and `react-native-safe-area-context` layout audit.
- **Fix (Commit `623250f`):**
  - Updated `src/app/(tabs)/_layout.tsx` to read `useSafeAreaInsets().bottom`, computing `bottomPadding = Math.max(insets.bottom, 8)` and applying `height: 60 + bottomPadding` and `paddingBottom: bottomPadding`.
  - Applied `insets.bottom` padding to the fixed bottom bars in `src/app/workout/[id].tsx` and `src/app/onboarding/index.tsx`, and added `'bottom'` to `SafeAreaView` edges in `src/app/workout/active.tsx`.
- **Verification:** Added regression test `DEF-07` in `src/__tests__/defects/defectRegressions.test.tsx` simulating an Android 3-button nav bar (`insets.bottom = 48`) and asserting `tabBarStyle` receives `paddingBottom: 48` and `height: 108` — PASS (`44/44` tests in `docs/evidence/test-results.txt`). Re-verified live on the physical Android device with EAS Preview Build #2 (`1ecd57e0`): all 5 bottom tabs now sit cleanly above the 3-button navigation bar (see [`docs/evidence/device-home-after-fix.jpg`](./evidence/device-home-after-fix.jpg) and [`docs/evidence/device-profile-after-fix.jpg`](./evidence/device-profile-after-fix.jpg)).
