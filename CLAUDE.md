# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Dev
npm start               # Start Expo dev server (opens QR + menu)
npm run ios             # Run on iOS simulator (requires Xcode)
npm run android         # Run on Android emulator

# Code quality
npm run lint            # ESLint via expo lint
npm run lint:fix        # ESLint with auto-fix
npm run format          # Prettier write (src/**)
npm run format:check    # Prettier check only
npm run typecheck       # tsc --noEmit
npx expo-doctor         # Check dependency versions against the Expo SDK
```

Expo SDK 58. Install native packages with `npx expo install`, not `npm install`, so versions match the SDK. `ios/` and `android/` are generated and git-ignored; change native config in `app.json`.

No test suite is configured yet.

## Architecture

### Routing (Expo Router, file-based)

All screens live under `src/app/`. Route groups control layout nesting:

```
src/app/
  _layout.tsx              # Root layout: ThemeProvider, AuthProvider, route guards, splash screen
  (auth)/                  # Signed-out screens: login, signup
  (tabs)/
    _layout.tsx            # NativeTabs shell (expo-router/native-tabs, NOT standard Tabs)
    (home)/index.tsx       # Dashboard
  create-group.tsx         # Modal
  group/[id]/
    index.tsx              # Group detail
    add-expense.tsx        # Modal
    budget.tsx
    members.tsx
```

Only files that are screens or layouts belong in `src/app/`. Shared UI goes in `src/components/`. Import navigation themes from `expo-router/react-navigation`, never `@react-navigation/*`.

### Authentication

`AuthProvider` (`src/providers/auth-provider.tsx`) holds the live Supabase `Session` and an `isInitialized` flag; read them with `useAuthContext()`. This is the single source of truth.

`RootNavigator` in `src/app/_layout.tsx` gates routes with `Stack.Protected`. Screens never redirect after sign-in or sign-out; the guards react to the session change. Register every new root-level screen inside the right `Stack.Protected` block.

### State

There is no global store. The group screens still use mock data held in each file.

### Theming

- **Token source**: `src/constants/theme.ts` exports `Colors` (light/dark palettes) and the `Theme` type.
- **Usage**: always consume via `useTheme()` from `src/hooks/use-theme.ts` — never hardcode hex values in components.
- Color palette: Deep Indigo primary (`#070235`), Teal accent (`#006a61`), cool-toned neutrals.

### Backend (Supabase)

- Client: `src/utils/supabase.ts` — typed with `Database` from `src/types/database.types.ts` (auto-generated, don't hand-edit).
- Env vars required: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_KEY` (in `.env`, git-ignored; see `.env.example`).
- Supabase project: `geiqnjxucmgkhqkrvpcn`, region `ap-south-1`.

**Schema** (8 tables, all with RLS):

| Table | Notes |
|---|---|
| `profiles` | Extends `auth.users`; auto-created on signup via DB trigger |
| `categories` | 10 defaults seeded per user on signup |
| `budgets` | Monthly/weekly, overall or per-category |
| `expenses` | Core transaction table |
| `groups` | Expense-splitting groups |
| `group_members` | Join table; RLS via `is_group_member()` security definer |
| `expense_splits` | Per-person split amounts; Realtime enabled |
| `settlements` | Debt payoff records; Realtime enabled |

Monetary amounts use `numeric(12,2)`. Timestamps use `timestamptz`.

### Path Aliases

`@/*` → `src/*` and `@/assets/*` → `assets/*` (configured in `tsconfig.json`). Use these everywhere — no relative `../` imports across feature boundaries.

### Forms

Use **React Hook Form + Zod** for all form screens, with `FormInput` (`src/components/ui/FormInput.tsx`) for text fields. Schema validation goes in the same file as the screen or in a co-located `schema.ts`.
