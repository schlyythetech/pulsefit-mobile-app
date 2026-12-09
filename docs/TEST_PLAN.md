# PulseFit — Testing Strategy & Test Plan

## 1. Testing Strategy

PulseFit uses a layered testing strategy to validate critical user journeys, data integrity, security boundaries, and edge cases:

1. **Unit Tests (Utilities & Mappers):** Pure TypeScript calculations (BMI, 1RM, streak, weekly activity aggregation, unit formatting) and snake_case ↔ camelCase database mappers.
2. **Component Tests (Jest + React Native Testing Library):** Atomic UI components (`Button`, `Input`) and composite cards (`WorkoutCard`) verifying rendering, interaction, disabled/loading states, and routing.
3. **Form Validation Tests:** Login and Registration screens powered by React Hook Form + Zod, testing both valid submissions and negative/edge inputs (malformed emails, short passwords, mismatched passwords, server auth errors).
4. **Navigation & Auth Guard Tests:** Root layout route protection verifying session loading state, unauthenticated redirect to `/(auth)/login`, incomplete onboarding redirect to `/onboarding`, and authenticated redirect to `/(tabs)`.
5. **Supabase API & Storage Integration Tests (Mocked):** Repository CRUD operations (`WorkoutRepository`, `FitnessRepository`) and `AvatarService` storage rules (MIME type filtering, 2 MB file size limit, user-scoped storage path, PostgREST / RLS error propagation).
6. **Manual Physical Device Checks:** End-to-end verification checklist executed on an Android physical phone against the EAS Preview build and live Supabase project.

### Tooling
- **Test Runner:** Jest (`~30.5.2`) with `jest-expo` (`~58.0.16`)
- **Component Testing:** `@testing-library/react-native` (`^14.1.1`)
- **Static Analysis:** TypeScript strict mode (`npm run typecheck`)
- **Evidence Log:** [`docs/evidence/test-results.txt`](./evidence/test-results.txt)

---

## 2. Automated Test Cases (Expected vs. Actual Results)

| ID | Category | Feature / Unit | Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|
| **TC-01** | UI Component | `Button` press & disabled states | Render enabled and disabled `Button`, trigger `fireEvent.press` | Enabled invokes `onPress` once; disabled ignores press | Enabled called 1x; disabled called 0x | PASS |
| **TC-02** | UI Component | `Button` loading state | Render `Button` with `loading={true}` | Label hidden; spinner shown | `queryByText('Saving')` returned `null` | PASS |
| **TC-03** | UI Component | `Input` label, error & icons | Render `Input` with error text and `rightIcon`, type text & press icon | Error visible, `onChangeText` and `onRightIconPress` invoked | All assertions passed | PASS |
| **TC-04** | UI Component | `WorkoutCard` actions | Render `WorkoutCard`, tap `Preview Routine`, then tap `Start` | Navigates to `/workout/:id`; `Start` initializes `activeWorkout` & navigates to `/workout/active` | Store updated and both routes pushed | PASS |
| **TC-05** | Forms (Edge) | Login form validation | Enter `not-an-email` & `123`, tap `Sign In` | Zod blocks submission and displays email + password error text | Both validation errors rendered; `login` not called | PASS |
| **TC-06** | Forms | Login valid submission | Enter valid email & password, tap `Sign In` | Calls `authStore.login` and routes to `/(tabs)` | Called with credentials; replaced route with `/(tabs)` | PASS |
| **TC-07** | Forms (Error) | Login server error banner | Mock `login` returning `false` with `Invalid login credentials` | Inline error banner shown; no navigation occurs | `login-error-banner` rendered with error text | PASS |
| **TC-08** | Navigation | Login links | Tap `Sign Up` and `Forgot password?` | Pushes `/(auth)/register` and `/(auth)/forgot-password` | Both routes pushed | PASS |
| **TC-09** | Forms (Edge) | Register validation | Enter 1-char name and mismatched passwords, tap submit | Shows name length and password mismatch errors; blocks submit | Both errors shown; `register` not called | PASS |
| **TC-10** | Forms | Register valid submission | Enter valid name, email, matching passwords, tap submit | Calls `authStore.register` and routes to `/onboarding` | Called with exact args; replaced route with `/onboarding` | PASS |
| **TC-11** | Navigation | RootLayout loading state | Set `isLoading: true`, render `RootLayout` | Displays session restoration loader; no redirect | Loader text visible; `router.replace` not called | PASS |
| **TC-12** | Navigation | Auth guard (unauthenticated) | Set `isAuthenticated: false` on `(tabs)` | Redirects to `/(auth)/login` | `router.replace('/(auth)/login')` called | PASS |
| **TC-13** | Navigation | Onboarding guard | Set `isAuthenticated: true`, `onboardingCompleted: false` on `(tabs)` | Redirects to `/onboarding` | `router.replace('/onboarding')` called | PASS |
| **TC-14** | Navigation | Auth guard (authenticated) | Set `isAuthenticated: true`, `onboardingCompleted: true` on `(auth)` | Redirects to `/(tabs)` | `router.replace('/(tabs)')` called | PASS |
| **TC-15** | Supabase API | Schema mappers | Map `ProfileRow` ↔ `UserProfile` & `WorkoutSession` insert row | Snake_case columns accurately mapped with `user_id` | Exact object match | PASS |
| **TC-16** | Supabase API | `WorkoutRepository` CRUD | Mock `fetchSessions`, `createSession`, `deleteSession` | Returns mapped domain objects; scopes delete by `id` & `user_id` | All CRUD assertions passed | PASS |
| **TC-17** | Supabase API (Error) | `WorkoutRepository` RLS/network error | Mock PostgREST RLS error on fetch and insert | Throws descriptive Error instead of silently failing | Descriptive errors thrown & caught | PASS |
| **TC-18** | Supabase API | `FitnessRepository` weight log | Mock `createWeightLog` | Inserts snake_case payload & returns mapped `WeightEntry` | Returned mapped entry | PASS |
| **TC-19** | Storage (Edge) | `AvatarService` MIME & size guards | Pass `image/gif` and >2 MB buffer | Rejects locally before calling Supabase Storage | Rejected with format/size errors | PASS |
| **TC-20** | Storage | `AvatarService` upload + signed URL | Upload valid PNG buffer | Uploads to `{userId}/avatar.png` and returns signed URL | Uploaded to exact scoped path | PASS |
| **TC-21** | Utilities | `calculateBMI`, `calculate1RM`, `calculateStreak` | Test all BMI ranges, zero/negative edge inputs, 1RM, streaks | Accurate categories, `Unknown` on invalid input, accurate counts | All assertions passed | PASS |
| **TC-22** | Utilities | Formatters & weekly activity | Test negative duration, metric/imperial weight & volume, same-day aggregation | Clean formatted strings & 7-day aggregated buckets | All assertions passed | PASS |

---

## 3. Manual Physical Device Verification Checklist (Android)

> Complete this checklist on your Android physical phone using the EAS `preview` APK connected to your live Supabase project. Mark `[x]` and record actual observations/screenshots.

- [x] **MD-01 — Cold Start & Auth Guard:** Fresh install opens on Login screen (not Home). *(Verified on physical Android device via EAS Preview Build #1/#2)*
- [x] **MD-02 — Account Sign-Up & Onboarding:** Register/sign in user (`usera@pulsefit.test`) → completes 4-step onboarding (`Denver`, `170 cm`, `60.0 kg`, `Weight Loss`, `Fri/Sat/Sun`) → lands on Home Dashboard; row persisted in Supabase `profiles` table.
- [x] **MD-03 — Session Persistence:** Force-close app and reopen (and upgrade from Build #1 to Build #2) → user stays signed in automatically as `Denver` without re-entering password.
- [ ] **MD-04 — Full Workout CRUD:** Start a workout → log sets → trigger Rest Timer → Finish & Save → appears in History → edit workout notes → delete session → verify changes in Supabase `workout_sessions` table.
- [ ] **MD-05 — Weight Tracking CRUD:** Log a new body weight entry in Progress tab → verify BMI updates → delete weight entry → verify in Supabase `weight_logs` table.
- [ ] **MD-06 — Profile Avatar Storage Upload:** Tap avatar in Profile tab → pick image from Android gallery → verify upload completes → confirm object exists at `avatars/{user_id}/avatar.*` in Supabase Storage.
- [ ] **MD-07 — Units & Theme Switching:** Toggle Metric ↔ Imperial and Dark ↔ Light mode → confirm UI updates immediately and persists across restart.
- [ ] **MD-08 — Offline / Error Handling:** Enable Airplane Mode → attempt to save workout or refresh History → confirm inline error banner appears without crashing.
- [ ] **MD-09 — Sign Out & Isolation:** Sign out → verify redirect to Login → sign in as User B → confirm zero data from User A is visible.

**Device Details (fill in when tested):**
- Device Model: `_________________________`
- Android Version: `_________________________`
- Build Profile / EAS Build ID: `_________________________`
- Date Tested: `_________________________`
