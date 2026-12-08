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

## 4. Multi-User RLS & Storage Verification (Live Run — PASSED 14/14)

> **Status:** **VERIFIED LIVE** against `https://gxcfhxjqtrkjskgxiuey.supabase.co` on `2026-12-08T17:50:57Z`.
> Full unmodified log: [`docs/evidence/rls-verification.txt`](./evidence/rls-verification.txt)

### Verified Live Test Results (`npm run verify:rls`)

| # | Security Assertion | Expected | Actual Live Result | Status |
|---:|---|---|---|---|
| 1 | User B INSERT own `workout_sessions` | Allowed | Created `id=9ba022ac-9317-41f9-a526-84f85972663b` | PASS |
| 2 | User B INSERT own `weight_logs` | Allowed | Created `id=c8630b5b-02ee-466c-abf3-0414f380f16c` | PASS |
| 3 | User B UPLOAD own `avatars/{userB}/rls-check.png` | Allowed | Upload succeeded | PASS |
| 4 | ANON SELECT `workout_sessions` | Denied / 0 rows | Returned 0 rows | PASS |
| 5 | ANON INSERT `weight_logs` | Denied | `new row violates row-level security policy for table "weight_logs"` | PASS |
| 6 | ANON DOWNLOAD private avatar | Denied | `Object not found` | PASS |
| 7 | User A INSERT own `workout_sessions` | Allowed | Created `id=2f77f334-c766-49f9-8443-bee802ba56e6` | PASS |
| 8 | User A UPLOAD own `avatars/{userA}/rls-check.png` | Allowed | Upload succeeded | PASS |
| 9 | User A SELECT User B `workout_sessions` | Denied / 0 rows | Returned 0 rows | PASS |
| 10 | User A UPDATE User B `workout_sessions` | Denied / 0 rows | Affected 0 rows | PASS |
| 11 | User A DELETE User B `workout_sessions` | Denied / 0 rows | Deleted 0 rows | PASS |
| 12 | User A INSERT `weight_logs` impersonating User B | Denied | `new row violates row-level security policy for table "weight_logs"` | PASS |
| 13 | User A DOWNLOAD User B avatar | Denied | `Object not found` | PASS |
| 14 | User A UPLOAD into User B avatar folder | Denied | `new row violates row-level security policy` | PASS |

### Re-running Locally

```powershell
$env:TEST_USER_A_EMAIL = "usera@pulsefit.test"
$env:TEST_USER_A_PASSWORD = "<userA-password>"
$env:TEST_USER_B_EMAIL = "userb@pulsefit.test"
$env:TEST_USER_B_PASSWORD = "<userB-password>"
npm run verify:rls | Tee-Object -FilePath docs\evidence\rls-verification.txt
```

You can also inspect all table & storage policies directly in the Supabase SQL Editor via [`supabase/rls_verification.sql`](../supabase/rls_verification.sql).
