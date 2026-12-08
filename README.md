# PulseFit — Full-Stack Fitness & Workout Mobile Application

PulseFit is a full-stack mobile fitness application built with **React Native**, **TypeScript (strict mode)**, **Expo SDK 58**, **Expo Router**, **Zustand**, and **Supabase** (PostgreSQL with Row Level Security, Authentication, and Private Storage).

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Mobile Framework** | React Native `0.88.1` + Expo SDK `58` |
| **Navigation** | Expo Router `~58.0.31` (file-based routing with auth guard) |
| **Language** | TypeScript `~6.0.3` (`strict: true`, 0 `any` usages) |
| **State Management** | Zustand `^5.1.0` with granular selectors |
| **Forms & Validation** | React Hook Form + Zod (`@hookform/resolvers`) |
| **Backend & Database** | Supabase (`@supabase/supabase-js`) — Auth, PostgreSQL + RLS, Private Storage |
| **Local Cache & Media** | `@react-native-async-storage/async-storage`, `expo-image-picker`, `expo-notifications` |
| **Testing** | Jest `~30.5.2` + `jest-expo` + React Native Testing Library `^14.1.1` |
| **Build & Deployment** | Expo Application Services (EAS Build, EAS Submit, EAS Update) |

---

## Core Features

- **Authentication & Session Persistence:** Email/password Sign-Up, Sign-In, Password Reset, automatic session restoration (`onAuthStateChange`), route protection guard (`_layout.tsx`), and full local cache clearing on Sign-Out.
- **4-Step Personalized Onboarding:** Goal selection, experience level, body biometrics, and weekly workout schedule synced to `public.profiles`.
- **Workout Hub & Live Active Tracker:** Filterable routines and exercise form guides, real-time workout elapsed timer, set-by-set weight/rep logging, and an automatic Rest Timer modal with `+30s / -15s / Pause / Skip`.
- **Full CRUD on Workout Sessions & Weight Logs:** Create, read (paginated), update workout notes, and delete workout sessions (`public.workout_sessions`) and body weight entries (`public.weight_logs`) with loading, empty, and error states.
- **Private Avatar Uploads (Supabase Storage):** Select an image from the device gallery (`expo-image-picker`), enforce client & server MIME/size limits (JPEG/PNG/WebP, ≤2 MB), upload to private folder `avatars/{user_id}/`, and display via signed URLs.
- **Analytics, Preferences & Theming:** Dynamic weekly activity chart computed from real sessions, BMI calculator, Metric (`kg/cm`) ↔ Imperial (`lbs`) unit conversion, and Dark / Light / System themes.

---

## Setup & Installation

### 1. Prerequisites
- Node.js `v18+` (verified on `v22.16.0`) and `npm`
- A free [Supabase](https://supabase.com) project
- An [Expo](https://expo.dev) account (for EAS builds)

### 2. Clone & Install Dependencies
```bash
git clone <your-github-repo-url>
cd fitness-workout-app
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` (`.env` is gitignored — never commit real keys):

```bash
cp .env.example .env
```

| Variable | Required | Description |
|---|:---:|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Yes | Your Supabase project HTTPS URL (`https://<project-ref>.supabase.co`) |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Yes | Your Supabase **public anon key** only (never use the `service_role` key in the mobile app) |

### 4. Apply Database Migrations & RLS Policies
Open your **Supabase Dashboard → SQL Editor** and execute either:
- The combined [`supabase/schema.sql`](./supabase/schema.sql), **or**
- The individual migrations in order:
  1. [`supabase/migrations/202612090001_initial_schema_and_rls.sql`](./supabase/migrations/202612090001_initial_schema_and_rls.sql)
  2. [`supabase/migrations/202612090002_storage_avatars_bucket.sql`](./supabase/migrations/202612090002_storage_avatars_bucket.sql)
  3. [`supabase/migrations/202612090003_performance_indexes.sql`](./supabase/migrations/202612090003_performance_indexes.sql)

---

## Run, Test & Build Commands

```bash
# Development server
npx expo start
npx expo start --android
npx expo start --ios

# Static TypeScript check (strict mode)
npm run typecheck

# Run full Jest + React Native Testing Library suite
npm test

# Verify live multi-user RLS & Storage isolation (requires .env + 2 test users)
npm run verify:rls

# Production / Preview builds via EAS
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build --profile preview --platform android
npx eas-cli@latest build --profile production --platform android
```

---

## Database Schema & ER Diagram

All 6 tables in `public` have Row Level Security (RLS) enabled, and `storage.buckets` (`avatars`) is private with folder-scoped policies (`(storage.foldername(name))[1] = auth.uid()::text`).

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1 (id)"
    AUTH_USERS ||--o{ WORKOUT_SESSIONS : "owns (user_id)"
    AUTH_USERS ||--o{ WEIGHT_LOGS : "owns (user_id)"
    AUTH_USERS ||--o{ USER_ACHIEVEMENTS : "owns (user_id)"
    AUTH_USERS ||--o| STORAGE_AVATARS : "private folder {uid}/"

    AUTH_USERS {
        uuid id PK
        text email
    }

    PROFILES {
        uuid id PK, FK
        text email
        text name
        text avatar_url
        text fitness_goal
        text experience_level
        numeric height_cm
        numeric weight_kg
        numeric target_weight_kg
        text[] preferred_workout_days
        text preferred_unit
        boolean notifications_enabled
        boolean rest_timer_sound
        boolean onboarding_completed
        timestamptz created_at
        timestamptz updated_at
    }

    WORKOUT_SESSIONS {
        uuid id PK
        uuid user_id FK
        text workout_id
        text workout_title
        timestamptz started_at
        timestamptz completed_at
        int duration_seconds
        int calories_burned
        numeric total_volume_kg
        jsonb exercises
        text notes
    }

    WEIGHT_LOGS {
        uuid id PK
        uuid user_id FK
        date date
        numeric weight_kg
        text note
    }

    USER_ACHIEVEMENTS {
        uuid id PK
        uuid user_id FK
        text achievement_id
        timestamptz unlocked_at
    }

    EXERCISES {
        text id PK
        text name
        text category
        text target_muscle
        text equipment
        text difficulty
    }

    WORKOUT_PLANS {
        text id PK
        text title
        text category
        text difficulty
        int duration_minutes
    }

    STORAGE_AVATARS {
        text bucket_id "avatars (private)"
        text name "{user_id}/avatar.{ext}"
    }
```

---

## Engineering Records & Assessment Documentation

- **Testing Plan & Device Checklist:** [`docs/TEST_PLAN.md`](./docs/TEST_PLAN.md)
- **Automated Test Execution Output:** [`docs/evidence/test-results.txt`](./docs/evidence/test-results.txt)
- **Debugging & Defect Resolution Log:** [`docs/DEBUG_LOG.md`](./docs/DEBUG_LOG.md)
- **Security & RLS Verification:** [`docs/SECURITY_VERIFICATION.md`](./docs/SECURITY_VERIFICATION.md) & [`docs/evidence/secret-scan.txt`](./docs/evidence/secret-scan.txt)
- **Performance Profiling (Before/After):** [`docs/PERFORMANCE.md`](./docs/PERFORMANCE.md) ([before](./docs/evidence/perf-before.txt) / [after](./docs/evidence/perf-after.txt))
- **EAS Production Config & Deployment:** [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md)
- **Capstone Demo Walkthrough Script:** [`docs/DEMO_SCRIPT.md`](./docs/DEMO_SCRIPT.md)

---

## Known Issues & Limitations

1. **Offline Write Queue:** Read data falls back to AsyncStorage cache when offline, but writes (`finishWorkout`, `logWeight`) require network connectivity when Supabase is configured; an offline sync queue is planned for v1.1.
2. **Exercise & Routine Catalog:** Built-in routines and exercise form guides ship locally in the bundle for instant zero-latency access; migrating catalog reads to seeded `public.exercises` / `public.workout_plans` rows with stale-while-revalidate caching is a planned enhancement.
3. **Session Token Storage Size:** Supabase Auth persists sessions in AsyncStorage because full JWT payloads can exceed `expo-secure-store`'s 2,048-byte limit on Android without a custom AES-chunked adapter.
4. **Live Supabase & EAS Build Execution:** Creating the remote Supabase instance, executing `npm run verify:rls`, and building/installing the preview APK via `eas build` require the developer's personal Supabase and Expo credentials (see [`docs/SECURITY_VERIFICATION.md`](./docs/SECURITY_VERIFICATION.md) and [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md)).

---

## License

MIT
