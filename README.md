# Expense Manager

A mobile app for tracking expenses, setting budgets and splitting costs with groups. Built with Expo SDK 58, Expo Router and Supabase.

## Setup

1. `npm install`
2. Copy `.env.example` to `.env` and fill in your Supabase URL and key.
3. For Android, tell Gradle where the SDK is. Add this to `~/.zshrc` and open a new terminal:

   ```bash
   export ANDROID_HOME="$HOME/Library/Android/sdk"
   ```

   The first build also downloads any missing SDK parts, about 1 GB.

4. `npm run ios` or `npm run android` to build and install the development app.

After the first build, `npm start` is enough unless native dependencies change.

## Checks

```bash
npm run lint
npm run typecheck
npm run format:check
npx expo-doctor
```
