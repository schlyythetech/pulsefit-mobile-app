# PulseFit - Premium Fitness & Workout Mobile Application

A modern, production-ready, dark-themed fitness mobile application built with **React Native**, **Expo SDK 58**, **TypeScript**, **Expo Router**, **Zustand**, and **Supabase**.

Designed with a high-performance visual identity inspired by Nike Training Club and Hevy: deep stealth charcoal backgrounds, electric neon lime (`#CCFF00`) accents, tactile feedback, and interactive live workout set logging.

---

## 📱 Features

### 1. Home Dashboard
- **Personalized Greeting**: Dynamic time-of-day greeting with current calendar date.
- **Weekly Workout Streak**: 7-day visual consistency ring and motivational badges.
- **Key Metrics Overview**: Real-time weekly calories burned, active workout minutes, and session count.
- **Today's Focus Recommendation**: Handpicked daily workout with one-tap quick start.
- **Active Workout Resumption Banner**: Appears automatically whenever a workout is in progress or paused.
- **Recent Activity Feed**: Summary cards of recently completed sessions.

### 2. Workout & Exercise Library
- **Dual Hub**: Seamless toggle between **Workout Routines** and the comprehensive **Exercise Form Guide**.
- **Instant Search & Filters**: Search by muscle group, exercise name, or equipment.
- **Filter Chips**: All, Strength Training, Upper Body, Lower Body, Full Body, Core, and HIIT.
- **Difficulty Tiers**: Beginner, Intermediate, and Advanced.
- **Rich Exercise Details**: Primary/secondary muscles, required equipment, step-by-step instructions, and coach's pro tips.

### 3. Active Workout Live Tracker
- **Real-Time Duration**: Live timer updating each second with pause/resume controls.
- **Set-by-Set Logging**: Interactive table for logging weights (kg/lbs) and reps.
- **Smart Rest Timer**: Automatically triggers when a set is marked complete, featuring large countdown digits, +30s / -15s controls, pause, and skip.
- **Workout Controls**: Previous/Next exercise pagination, custom set addition, and set deletion.
- **Completion Flow**: Notes logging, total volume computation (kg lifted), calories calculation, and celebratory milestone summary.

### 4. Progress & Analytics
- **Aggregated Stats**: Lifetime workouts completed, total active hours, calories burned, and volume lifted.
- **Activity Visualizer**: Weekly bar chart toggling between active workout minutes and calories.
- **Body Weight Tracker**: Target weight comparison, BMI calculator with health classification, and interactive "Log Weight" dialog.
- **Achievements & Milestones**: Unlocked badges and progress bars towards fitness goals.

### 5. Workout History
- Chronological timeline of all logged sessions.
- Expandable set-by-set breakdown with weight, reps, and Personal Best (PB) indicators.

### 6. User Profile & Settings
- Editable fitness biometrics (Height, Weight, Target Weight, Goal).
- Weekly workout days schedule selector (Mon - Sun).
- Push notification toggle for daily 8:00 AM workout reminders.
- Rest timer alert audio toggle.
- Unit preference switch (Metric `kg/cm` vs Imperial `lbs/ft`).
- Supabase cloud synchronization status indicator.

### 7. Onboarding & Authentication
- **Onboarding Flow**: 4-step wizard guiding goal selection, experience level, biometric baseline, and preferred training days.
- **Auth System**: Login, Sign Up, and Password Reset powered by React Hook Form & Zod validation.
- **Instant Demo Access**: Seamless one-tap guest login that works out of the box with zero external configuration required.

---

## 🛠️ Technology Stack

- **Framework**: React Native with [Expo SDK 58](https://expo.dev)
- **Routing**: [Expo Router v58](https://docs.expo.dev/router/introduction/) (File-based navigation)
- **Language**: TypeScript (Strict mode enabled, 0 type errors)
- **Icons**: [Lucide React Native](https://lucide.dev) & [react-native-svg](https://github.com/software-mansion/react-native-svg)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **Form Handling & Validation**: [React Hook Form](https://react-hook-form.com) & [Zod](https://zod.dev)
- **Local Persistence**: `@react-native-async-storage/async-storage`
- **Notifications**: `expo-notifications`
- **Backend & Database**: [Supabase](https://supabase.com) (PostgreSQL with Row Level Security)

---

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher recommended, tested on v22.16.0)
- npm or yarn

### Installation

```bash
# Clone the repository and navigate to the project directory
cd fitness-workout-app

# Install dependencies (already completed if cloned locally)
npm install --legacy-peer-deps
```

### Running the Application

```bash
# Start the Expo development server
npx expo start

# Run on Android emulator / connected device
npx expo start --android

# Run on iOS simulator (requires macOS)
npx expo start --ios

# Run in Web browser
npx expo start --web
```

---

## 📱 Testing on Physical Devices

### Android
1. Install **Expo Go** from the Google Play Store on your Android device.
2. Run `npx expo start` on your computer.
3. Open the Expo Go app and scan the QR code displayed in the terminal.

### iOS
1. Install **Expo Go** from the Apple App Store on your iPhone.
2. Run `npx expo start` on your computer.
3. Open the iOS Camera app and scan the QR code displayed in the terminal to launch the project inside Expo Go.

---

## 🗄️ Supabase Configuration (Optional)

The application features an **offline-first local persistence architecture** using AsyncStorage. It is 100% functional immediately without any external credentials.

To connect your own remote Supabase database:

1. Create a free project at [supabase.com](https://supabase.com).
2. Go to **SQL Editor** in the Supabase Dashboard and execute the SQL script located in:
   ```
   supabase/schema.sql
   ```
3. Copy your project credentials and add them to a `.env` file in the project root:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
   ```
4. Restart the Expo server (`npx expo start -c`). The application will automatically detect the credentials and sync profiles and workout sessions to your Supabase PostgreSQL database.

---

## 📁 Project Structure

```
fitness-workout-app/
├── app.json                  # Expo application configuration & plugins
├── package.json              # Project dependencies and scripts
├── tsconfig.json             # TypeScript configuration with @/* aliases
├── supabase/
│   └── schema.sql            # PostgreSQL schema, RLS policies & triggers
├── src/
│   ├── app/                  # Expo Router file-based screens
│   │   ├── _layout.tsx       # Root layout, theme provider & global Rest Timer
│   │   ├── (tabs)/           # 5-tab bottom navigation
│   │   │   ├── _layout.tsx   # Custom dark bottom tab bar
│   │   │   ├── index.tsx     # Home Dashboard
│   │   │   ├── workouts.tsx  # Workouts & Exercise Library
│   │   │   ├── progress.tsx  # Progress Analytics & Body Weight
│   │   │   ├── history.tsx   # Workout History & Completed Sets
│   │   │   └── profile.tsx   # User Profile, Schedule & Settings
│   │   ├── (auth)/           # Authentication screens
│   │   │   ├── _layout.tsx   # Auth stack
│   │   │   ├── login.tsx     # Login screen with Demo mode
│   │   │   ├── register.tsx  # Registration with Zod validation
│   │   │   └── forgot-password.tsx
│   │   ├── onboarding/       # Interactive 4-step onboarding
│   │   │   └── index.tsx
│   │   ├── workout/
│   │   │   ├── [id].tsx      # Workout details & routine preview
│   │   │   └── active.tsx    # Live workout tracker & set logger
│   │   └── exercise/
│   │       └── [id].tsx      # Exercise anatomy & step-by-step guide
│   ├── components/
│   │   ├── ui/               # Reusable atomic design components
│   │   │   ├── Badge.tsx
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Header.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── ProgressBar.tsx
│   │   │   ├── RestTimerModal.tsx
│   │   │   └── StatCard.tsx
│   │   ├── dashboard/        # Dashboard widgets
│   │   │   ├── DailyRecommendationCard.tsx
│   │   │   └── WeeklyStreakCard.tsx
│   │   ├── exercises/        # Exercise cards
│   │   │   └── ExerciseCard.tsx
│   │   ├── progress/         # Chart visualizers
│   │   │   └── ActivityChart.tsx
│   │   └── workouts/         # Workout cards
│   │       └── WorkoutCard.tsx
│   ├── constants/
│   │   └── theme.ts          # Color palette, spacing, and typography
│   ├── services/
│   │   ├── mockData.ts       # Realistic exercises, workouts & history
│   │   ├── notifications.ts  # Expo notification scheduler
│   │   ├── storage.ts        # AsyncStorage persistence layer
│   │   └── supabase.ts       # Supabase client setup
│   ├── store/
│   │   ├── authStore.ts      # Authentication & user profile state
│   │   ├── fitnessStore.ts   # Weight history, weekly activities & achievements
│   │   └── workoutStore.ts   # Active workout tracker & rest timer
│   ├── types/
│   │   └── index.ts          # TypeScript domain models
│   └── utils/
│       ├── calculations.ts   # BMI, 1RM, and streak calculations
│       └── formatters.ts     # Dates, durations, and volume formatters
```

---

## 🚢 Production Builds (EAS Build)

To generate standalone production `.apk`/`.aab` (Android) or `.ipa` (iOS) binaries:

```bash
# Install EAS CLI
npm install -g eas-cli

# Log in to Expo
eas login

# Configure EAS build
eas build:configure

# Build for Android
eas build --platform android --profile production

# Build for iOS
eas build --platform ios --profile production
```

---

## 📄 License

MIT

