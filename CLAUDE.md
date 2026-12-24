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

Signing in is optional. Everyone starts on Home; personal screens work without an account, while group screens and `(auth)` sit in `Stack.Protected` blocks in `src/app/_layout.tsx` (groups need a session, `(auth)` needs none). Screens never redirect after sign-in or sign-out; the guards react to the session change. Register every new root-level screen in the right place: outside the guards if a guest can use it, inside the session guard if it needs an account.

When a guest signs in, `AuthProvider` moves the data they kept on the phone into the account (`src/data/personal/move-guest-data.ts`) before it exposes the new session. Signing out leaves an empty guest mode.

### State

There is no global store. Screens load data through hooks in `src/hooks/` that reload on focus (`useLoadOnFocus`).

Personal data (expenses, categories, budgets) goes through a `PersonalStore` (`src/data/personal/`), got with `usePersonalStore()`: a SQLite database on the phone (`local.ts`, expo-sqlite, amounts in paise) for guests, and Supabase (`cloud.ts`) once signed in. Never query the personal tables directly from a screen; add a method to both stores. A guest's data must never be sent to Supabase until they sign in. Group data needs an account and uses Supabase directly.

### Theming

- **Token source**: `src/constants/theme.ts` exports `Colors` (light/dark palettes) and the `Theme` type.
- **Usage**: always consume via `useTheme()` from `src/hooks/use-theme.ts` — never hardcode hex values in components.
- Color palette: Deep Indigo primary (`#070235`), Teal accent (`#006a61`), cool-toned neutrals.

### Backend (Supabase)

- Client: `src/utils/supabase.ts` — typed with `Database` from `src/types/database.types.ts` (auto-generated, don't hand-edit).
- Env vars required: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_KEY` (in `.env`, git-ignored; see `.env.example`).
- Supabase project: `geiqnjxucmgkhqkrvpcn`, region `ap-south-1`.
- Migrations: `supabase/migrations/`, one file per migration applied to the project, named `<version>_<name>.sql` with the version the database recorded. Add the file whenever a migration is applied, with the exact SQL that ran.

**Schema** (all tables with RLS):

| Table                  | Notes                                                                                                    |
| ---------------------- | -------------------------------------------------------------------------------------------------------- |
| `profiles`             | Extends `auth.users`; auto-created on signup via DB trigger                                              |
| `categories`           | 10 defaults seeded per user on signup                                                                    |
| `budgets`              | Monthly/weekly, overall or per-category                                                                  |
| `expenses`             | Core transaction table                                                                                   |
| `groups`               | Shared groups; budget period (monthly or total) and an overall budget                                    |
| `group_members`        | Named people in a group; `user_id` is empty for people without an account. RLS via `is_group_member()`   |
| `group_categories`     | Each group's own categories (10 defaults seeded by `create_group`), with an optional budget each         |
| `group_expenses`       | A group expense: payer, group category, split type; saved with its shares through `save_group_expense()` |
| `group_expense_shares` | One row per person in an expense, payer included; a deferred check makes them add up to the amount       |
| `group_settlements`    | Payments between members, recorded to settle balances                                                    |

Group and personal data never mix: group expenses don't count towards personal spending, budgets or categories.

Monetary amounts use `numeric(12,2)`. Timestamps use `timestamptz`.

### Path Aliases

`@/*` → `src/*` and `@/assets/*` → `assets/*` (configured in `tsconfig.json`). Use these everywhere — no relative `../` imports across feature boundaries.

### Forms

Use **React Hook Form + Zod** for all form screens, with `FormInput` (`src/components/ui/FormInput.tsx`) for text fields. Schema validation goes in the same file as the screen or in a co-located `schema.ts`.
