# PulseFit — Security & Access Control Verification

## 1. Authentication & Session Security

| Control | Implementation | File Reference |
|---|---|---|
| **Sign-Up / Sign-In / Sign-Out** | Uses Supabase Auth (`signUp`, `signInWithPassword`, `signOut`) with Zod form validation. | `src/store/authStore.ts`, `src/app/(auth)/login.tsx`, `src/app/(auth)/register.tsx` |
| **Session Persistence & Refresh** | `persistSession: true`, `autoRefreshToken: true`, `detectSessionInUrl: false` with `onAuthStateChange` listener. | `src/services/supabase.ts`, `src/store/authStore.ts` |
| **Route Protection Guard** | Unauthenticated users on `(tabs)` or feature routes are redirected to `/(auth)/login`; incomplete onboarding redirects to `/onboarding`. | `src/app/_layout.tsx` |
| **Cross-Account Cache Isolation** | `logout()` removes local AsyncStorage keys (`USER_PROFILE`, `WORKOUT_SESSIONS`, `WEIGHT_HISTORY`, `ACHIEVEMENTS`) and resets Zustand stores. | `src/store/authStore.ts`, `src/app/_layout.tsx` |
| **Client-Side Key Hygiene** | Client reads only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`. The `service_role` key is never referenced or bundled. | `src/services/supabase.ts`, `.env.example` |

---

## 2. Row Level Security (RLS) Policy Matrix

RLS is explicitly enabled on **all 6 tables** in `supabase/migrations/202612090001_initial_schema_and_rls.sql` and on `storage.objects` in `supabase/migrations/202612090002_storage_avatars_bucket.sql`.

| Table / Bucket | RLS Enabled | `anon` Role | `authenticated` — Own Data | `authenticated` — Another User's Data |
|---|:---:|---|---|---|
| `public.profiles` | Yes | Denied | SELECT / INSERT / UPDATE / DELETE (`auth.uid() = id`) | Denied |
| `public.workout_sessions` | Yes | Denied | SELECT / INSERT / UPDATE / DELETE (`auth.uid() = user_id`) | Denied |
| `public.weight_logs` | Yes | Denied | SELECT / INSERT / UPDATE / DELETE (`auth.uid() = user_id`) | Denied |
| `public.user_achievements` | Yes | Denied | SELECT / INSERT / UPDATE / DELETE (`auth.uid() = user_id`) | Denied |
| `public.exercises` | Yes | Denied | SELECT only (catalog read-only) | Read-only shared catalog |
| `public.workout_plans` | Yes | Denied | SELECT only (catalog read-only) | Read-only shared catalog |
| `storage.buckets` (`avatars`) | Yes (`public = false`) | Denied | SELECT / INSERT / UPDATE / DELETE inside `{auth.uid()}/` folder only (max 2 MB; JPEG/PNG/WebP) | Denied |

---

## 3. Secret Scan & Repository Hygiene Evidence (Executed)

Full automated scan output is recorded in [`docs/evidence/secret-scan.txt`](./evidence/secret-scan.txt):

- `.gitignore` verified via `git check-ignore -v .env` → matched `.gitignore:34:.env`.
- Tracked `.env*` files via `git ls-files ".env*"` → `.env.example` only (placeholder values).
- Working-tree regex scan (`service_role|eyJhbGciOi|sk_live_|BEGIN RSA PRIVATE KEY|BEGIN PRIVATE KEY|password123`) → **ZERO MATCHES FOUND (CLEAN)**.
- Full Git commit history scan (`git log -p --all`) → **ZERO MATCHES FOUND IN GIT HISTORY (CLEAN)**.

---

## 4. Multi-User RLS & Storage Verification (Live Run Instructions)

> **Current Status:** Automated verification script ([`scripts/verify-rls.mjs`](../scripts/verify-rls.mjs)) and SQL inspector ([`supabase/rls_verification.sql`](../supabase/rls_verification.sql)) are ready. **Live execution is pending creation of your Supabase project** (results are never fabricated).

### How to Execute and Capture Live Evidence

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in Supabase Dashboard and run [`supabase/schema.sql`](../supabase/schema.sql) (or migrations `0001`, `0002`, and `0003` in order).
3. Run [`supabase/rls_verification.sql`](../supabase/rls_verification.sql) in the SQL Editor and take a screenshot confirming `rls_enabled = true` on all 6 tables and `public = false` on the `avatars` bucket.
4. Create two test users in **Authentication → Users** (e.g., `usera@pulsefit.test` and `userb@pulsefit.test`).
5. Copy `.env.example` to `.env` and fill in your `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (public anon key only).
6. Run the automated 2-user + anon RLS & Storage verification script in PowerShell and save the real log:

```powershell
$env:TEST_USER_A_EMAIL = "usera@pulsefit.test"
$env:TEST_USER_A_PASSWORD = "YourTestPasswordA!"
$env:TEST_USER_B_EMAIL = "userb@pulsefit.test"
$env:TEST_USER_B_PASSWORD = "YourTestPasswordB!"
npm run verify:rls | Tee-Object -FilePath docs\evidence\rls-verification.txt
```

The script verifies **12 security assertions** (Anon denied, User A allowed own DB rows & own storage folder, User A denied User B's rows across SELECT/UPDATE/DELETE/spoofed INSERT, and User A denied reading or writing User B's avatar folder) and cleans up all synthetic test records automatically.
