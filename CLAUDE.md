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
npm test                # Tests (Node's test runner)
npx expo-doctor         # Check dependency versions against the Expo SDK
```

Expo SDK 58. Install native packages with `npx expo install`, not `npm install`, so versions match the SDK. `ios/` and `android/` are generated and git-ignored; change native config in `app.json`.

`npm test` runs the tests in `src/**/*.test.ts` with Node's own test runner. Only files with plain rules have them, such as those for bank messages and due dates. Tests import files by relative path with `.ts`, as Node doesn't know `@/`.

### Release builds

`eas.json` has two profiles, both with the `production` environment on Expo: `preview` makes an APK to install directly, `production` an app bundle for Google Play. Expo keeps the version code and raises it for each production build; the version people see is `version` in `app.json`. `.env` and `google-services.json` are git-ignored, so Expo's builds get them from its environment variables; `app.config.js` reads the file's path from `GOOGLE_SERVICES_JSON`. Update those variables when the local files change.

Over-the-air updates (`expo-updates`) change the JavaScript and images of an installed app without a new build:

```bash
npm run phone:update -- --message "What changed"   # Sends the code in this folder to the `preview` APK
npm run phone:build                                # A new APK, needed when native code changed
```

`.eas/workflows/update-phone.yml` does this on Expo's servers after a push or merge to `develop`: it runs the type check, lint and tests, then sends an update, or builds an APK if none has the same native code. `npm run phone:workflow` starts it by hand with the code in this folder. Pushes start it only while the GitHub repository is connected to the Expo project.

Each build profile has its own channel, `preview` or `production`, so these never reach people on Google Play. An update only reaches builds with the same native fingerprint (`runtimeVersion` in `app.json`, exceptions in `fingerprint.config.js`): after changing native packages, `app.json`, `plugins/` or `modules/`, build again. Phones download an update when the app opens, or when it is returned to after half an hour, and use it from the next start; `UpdateCard` on Home offers that restart. Import `expo-updates` only through `src/utils/app-updates.ts`. The last line of Profile (`src/utils/app-version.ts`) says when the code in use was made.

`app.json` blocks the permissions for drawing over other apps and for shared storage, which libraries add but the app doesn't use, and turns off Android's backup: guests are told that nothing leaves their phone.

## Architecture

### Routing (Expo Router, file-based)

All screens live under `src/app/`. Route groups control layout nesting:

```
src/app/
  _layout.tsx              # Root layout: ThemeProvider, AuthProvider, route guards, splash screen
  (auth)/                  # Signed-out screens: login, signup
  (tabs)/
    _layout.tsx            # Tabs from expo-router/js-tabs, drawn by src/components/tab-bar.tsx
    (home)/index.tsx       # Dashboard: personal budget, two newest groups, categories, recent
    expenses.tsx           # Personal expenses by month
    insights.tsx
    groups.tsx             # Groups list; a sign-in prompt for guests
  profile.tsx              # Opened from the avatar on Home
  delete-account.tsx       # From Profile, for people with an account
  reset-password.tsx       # From there, for a forgotten password; signed-out people use (auth)/forgot-password
  bank-messages.tsx        # Android only: what reading bank messages means, then its settings
  review-payments.tsx      # Modal: approve or skip each payment found in them
  notifications.tsx        # Daily reminder, payment reminders and group notifications, from Profile
  create-group.tsx         # Modal
  personal/
    upcoming.tsx           # Planned payments: due ones to mark as paid or skip, then the next of each
    add-planned.tsx        # Modal, as are planned/[id].tsx (edit) and pay-planned.tsx (the expense form)
    category-expenses.tsx  # One category's expenses in a month, from Home and Insights
    merchant-expenses.tsx  # The same for one merchant, from Insights
  group/[id]/
    index.tsx              # Group detail: budget, balances, expenses and payments by day
    category-expenses.tsx  # The same for a group, from its Insights
    merchant-expenses.tsx
    add-expense.tsx        # Modal; the same form as personal/add-expense, with the group chosen
    budget.tsx
    members.tsx            # Opened from the avatars under the group's name; members leave here
    expense/[expenseId].tsx  # The form, or read-only details for people who can't change it
```

Only files that are screens or layouts belong in `src/app/`. Shared UI goes in `src/components/`. The tab bar floats over the screens, so tab screens pad their content with `useTabBarSpace()`. Import navigation themes from `expo-router/react-navigation`, never `@react-navigation/*`.

If a screen breaks while drawing, `ErrorScreen` takes its place and the rest keeps working: every navigator has `screenLayout={screenBoundary}` (`src/components/screen-boundary.tsx`), so give it to new ones too. `ErrorBoundary` in the root layout covers everything outside the screens. Errors in event handlers and promises don't reach either, so handle those where they happen.

### Authentication

`AuthProvider` (`src/providers/auth-provider.tsx`) holds the live Supabase `Session` and an `isInitialized` flag; read them with `useAuthContext()`. This is the single source of truth.

Signing in is optional. Everyone starts on Home; personal screens work without an account, while group screens and `(auth)` sit in `Stack.Protected` blocks in `src/app/_layout.tsx` (groups need a session, `(auth)` needs none). Screens never redirect after sign-in or sign-out; the guards react to the session change. Register every new root-level screen in the right place: outside the guards if a guest can use it, inside the session guard if it needs an account.

When a guest signs in, `PowerSyncProvider` (`src/providers/powersync-provider.tsx`) waits for the account's rows, then moves the guest's data into the account (`src/data/personal/move-guest-data.ts`): nothing in the account is replaced. If the account already has expenses it asks first; after "Not now", Profile offers to add them later. Signing out clears the phone's copy of the account, never guest data that was not moved; the Profile screen warns first about that, and about changes that have not uploaded yet.

Deleting an account (`delete-account.tsx`) is done by the database, in one step: `delete_account()` removes the person's own data and groups nobody else has joined, passes their other groups to the joined member added earliest, and keeps their expenses and payments in shared groups under the name "Former member". It refuses unless the password was entered in the last five minutes, so the app signs in again on a separate client (`createRecoveryClient()`) and calls it there. `account_deletion_preview()` says what would happen to each group. A new table with a person's data must be deleted with `profiles`, or by that function.

### State

There is no global store. Screens load data through hooks in `src/hooks/` that reload on focus (`useLoadOnFocus`). The tabs start again when the day changes (`useToday`), as the React Compiler would otherwise keep yesterday's date on screen.

Personal data (expenses, categories, budgets) is device-first, through PowerSync (`src/powersync/`). Screens use a `PersonalStore` (`src/data/personal/store.ts`), got with `usePersonalStore()`, which reads and writes the phone's PowerSync database for everyone: a guest's rows in the local-only `local_` tables, which never sync, and a signed-in user's rows in the synced tables, which upload to Supabase through `supabase-uploader.ts` when online and download changes from other devices. Never query these tables directly from a screen; add a store method. The phone's tables have no database rules, so the store checks the ones Supabase enforces (unique category names, one budget per category and month, no deleting a category with expenses). Amounts are text with two decimals, as Postgres sends `numeric`. List hooks reload on `useReloadOnPersonalChange` as well as on focus. A guest's data must never be sent to Supabase until they sign in.

PowerSync Cloud syncs only `expenses`, `categories`, `budgets` and `planned_payments` (publication `powersync`; sync stream: rows where `user_id` is the signed-in user). A new synced column needs adding to `src/powersync/schema.ts`, the sync config and the publication. The app syncs over a WebSocket, because PowerSync's HTTP stream doesn't arrive on Android. Needs `EXPO_PUBLIC_POWERSYNC_URL`. `SyncStatus` on Profile says whether everything on the phone has reached the account, from PowerSync's status and its list of changes to send; the wording is in `src/utils/sync-status.ts`.

Group data needs an account and uses Supabase directly (online only, with Realtime). Supabase returns at most 1,000 rows for a request, without an error, so load anything that is added up with `loadAll()` (`src/utils/load-all.ts`). The one exception is the groups list: `src/utils/saved-groups.ts` keeps its last copy on the phone, without other people's emails, so Home doesn't jump while it loads and lists still show offline. Signing out deletes it.

### Theming

- **Token source**: `src/constants/theme.ts` exports `Colors` (light/dark palettes) and the `Theme` type.
- **Usage**: always consume via `useTheme()` from `src/hooks/use-theme.ts` — never hardcode hex values in components.
- Color palette: pastel lavender on warm off-white (light) or charcoal (dark). `primary` is a pastel for fills only, with `onPrimary` on top; for text, icons, outlines and spinners use `accent`. Budget bars are `ProgressBar`, outlined unless given a `trackColor`, and use `getBudgetBarColor`; text over budget uses `error`, and nearly used `budgetNearText`.
- **Fonts**: Nunito for text (the default in `ThemedText`; set it on every `TextInput`) and Baloo 2 for titles and large amounts, through `Fonts` in `theme.ts`. Both are embedded by the `expo-font` plugin in `app.json`, so font changes need a native rebuild. Set weights with `fontWeight`: Nunito has 400 to 700, Baloo 2 has 600 and 700.
- **Category icons**: our own SVG drawings in `src/constants/category-icons.tsx`, keyed by the name stored in the database (never rename one). A new icon also goes in `CATEGORY_ICON_GROUPS`, or nobody can choose it. Show them with `CategoryIcon`. Each icon has its own fixed colour, with its shades in `CATEGORY_TONES` (`category-colors.ts`); people don't choose one. The `color` column is still required, so the form saves the icon's colour there, but the app doesn't read it for display.
- **Months**: `MonthSwitcher` steps through months; pressing the name opens `MonthPicker`, a sheet with a year's months.
- **Dialogs**: `showDialog()` (`src/utils/dialog.ts`) for every message and question, never React Native's `Alert`, which it works like. `DialogHost` in the root layout draws them as a sheet, one at a time. Pass `picture: 'bird'` with good news, which would otherwise get an "!".
- **Interface icons**: our own outline drawings in `src/components/icon.tsx`, the same as in the design mockup. Show them with `Icon`; add new ones there in the same line style.
- **Illustrations**: `BirdScene` (`src/components/bird-scene.tsx`) draws the SpendNest bird for sign-in, welcome and empty screens; it is made for a `hero` background. `BudgetCard` shows the bird with a personal or group budget.
- **Native colours**: `plugins/with-android-accent.js` (set in `app.json`) colours Android's own dialogs, date picker and text cursor with `accent`. The icon and splash screen show the bird in its nest; `assets/images/` has the PNGs and `assets/expo.icon` the iOS drawing. All of these need a native rebuild.
- **Light and dark**: follows the phone unless changed in Profile. `useAppearance()` keeps the choice on the phone and applies it with `Appearance.setColorScheme`, so `useColorScheme` is always right. A screen with a pale top in both modes shows `HeroStatusBar` for dark status bar icons, never `StatusBar` itself, which would keep them on the screens opened over it.
- **Motion**: Reanimated, 150–350ms, transforms and opacity only. It respects the system's reduced-motion setting.

### Backend (Supabase)

- Client: `src/utils/supabase.ts` — typed with `Database` from `src/types/database.types.ts` (auto-generated, don't hand-edit).
- Env vars required: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_KEY` (in `.env`, git-ignored; see `.env.example`).
- Supabase project: `geiqnjxucmgkhqkrvpcn`, region `ap-south-1`.
- Migrations: `supabase/migrations/`, one file per migration applied to the project, named `<version>_<name>.sql` with the version the database recorded. Add the file whenever a migration is applied, with the exact SQL that ran.

**Schema** (all tables with RLS):

| Table                   | Notes                                                                                                    |
| ----------------------- | -------------------------------------------------------------------------------------------------------- |
| `profiles`              | Extends `auth.users`; auto-created on signup via DB trigger                                              |
| `categories`            | 10 defaults seeded per user on signup                                                                    |
| `budgets`               | Monthly/weekly, overall or per-category                                                                  |
| `expenses`              | Core transaction table                                                                                   |
| `planned_payments`      | Payments to come, once or repeating; only their owner sees them, also when they are for a group          |
| `groups`                | Shared groups; budget period (monthly or total) and an overall budget                                    |
| `group_members`         | Named people in a group; `user_id` is empty for people without an account. RLS via `is_group_member()`   |
| `group_categories`      | Each group's own categories (10 defaults seeded by `create_group`), with an optional budget each         |
| `group_expenses`        | A group expense: payer, group category, split type; saved with its shares through `save_group_expense()` |
| `group_expense_shares`  | One row per person in an expense, payer included; a deferred check makes them add up to the amount       |
| `group_settlements`     | Payments between members, recorded to settle balances                                                    |
| `notification_settings` | What each person hears about from groups; no row means everything                                        |
| `muted_groups`          | Groups a person hears nothing from                                                                       |

Group and personal data never mix: group expenses don't count towards personal spending, budgets or categories. The Expenses and Insights tabs have a switch (`PlaceSwitcher`, `usePlace()`) for people in groups: Personal, All, or one group. All only adds them up for display: personal expenses plus the user's own shares (`loadMyShares`), with each category and merchant kept apart per place and labelled with it, and no budget, as none covers both. A single group shows whole expenses, as its own page does. If either part of All can't load, show no total rather than a smaller one. Home says "personal" in its totals for people in groups. Budgets don't carry over to a new month; `CopyBudgets` offers last month's on Home and Budgets.

Monetary amounts use `numeric(12,2)`. Timestamps use `timestamptz`.

### Upcoming payments

A planned payment (`planned_payments`) is never spending: nothing counts it until it is marked as paid, which adds an ordinary expense. It is personal data in the `PersonalStore`, also when it is for a group. `src/utils/repeat-dates.ts` holds the rules for due dates and imports nothing, for its tests. `next_date` is the oldest date not yet paid or skipped; later dates are counted from `start_date`, so the 31st comes back after February. Only the oldest date can be paid or skipped. A payment can repeat a number of times, but only the date of the last one is saved (`end_date`): `lastDueDate` and `paymentsLeft` turn one into the other, so skipping uses one up. `useRepeatLater` gives both expense forms their row: "Repeat this payment", or the payment that `findRepeat` says it already repeats as. `payPlannedPayment` adds a personal expense and moves on in one transaction; a group expense is saved online first, then `finishDueDate` moves on. Both do nothing for a date already handled. Home lists the next few (`HomeUpcoming`), and `BudgetCard` says what personal payments are still due this month (`due`) without taking it from what is left. When nothing more is due, the row is deleted.

### Notifications

`expo-notifications`, set up as a plugin in `app.json`; changing its options needs a native rebuild. Settings are in `src/app/notifications.tsx`, opened from Profile. The daily reminder (`src/utils/reminder.ts`) is planned by the phone itself, so it works for guests and offline: one notification a day for the next 30 days, planned again each time the app opens. Call `skipReminderToday()` after adding any expense. Reminders of upcoming payments (`src/utils/due-reminders.ts`) work the same way with settings and an Android channel of their own, on from the start at 9:00: `useDueReminderPlanner` plans the next 30 again whenever payments change. iOS allows an app 64 in all. Without the exact alarm permission, Android may deliver it up to an hour late. A notification opens the path in its `data.url` (`src/hooks/use-notification-links.ts`). Never commit Firebase's private key (`*firebase-adminsdk*.json`).

Group notifications are decided in the database: triggers on expenses, shares, payments and members write the message, and `private.notify` skips whoever made the change, turned that kind off or muted the group, then sends it through Expo's push service with `pg_net`. The triggers swallow their own errors, so a failed notification never stops a save. Phones are in `private.push_tokens`, which only `register_push_token()` and `remove_push_token()` change; `src/utils/push.ts` calls them as people sign in and out. It needs the Expo project ID in `app.json` (`extra.eas.projectId`) and does nothing without it. Android also needs `google-services.json` from the Firebase console in the project folder (git-ignored; prebuild fails without it). `NotificationAsk` offers notifications once after creating or joining a group, and once on Upcoming with a payment in it.

### Bank messages (Android only)

Finds payments in the phone's SMS and lets the person add or skip each one. **Private by design, and it must stay so:** message text is only held in memory on the phone. Never save, log or send it, pass it to another service, or put a real message in this public repository (tests use made-up ones). Only `READ_SMS` is allowed, never receiving or sending.

- `modules/bank-messages/` is our own small Expo module in Kotlin. It gives only messages from named senders, never from phone numbers. Changing it needs a native rebuild.
- `src/utils/bank-message.ts` holds the rules: which messages are payments, and their amount, merchant and date. It imports nothing, and tests check that it and the other files that touch messages can't send or log. Add a test with every new wording.
- `src/utils/bank-inbox.ts` reads the inbox and keeps the settings and the IDs of reviewed messages in AsyncStorage. `BankMessagesProvider` looks for payments when the app opens or comes back; read them with `useBankMessages()`. `isAvailable` is false on iOS and in builds without the module.
- `useBankReview` adds what is known: the category that merchant had last time, and an expense of the same amount that day, or within 3 days at the same merchant ("You may have added this already"). `src/utils/match-bills.ts` finds the upcoming payment it may pay, within 7 days of its due date (3 if weekly): the same merchant and amount is chosen already, one of the two is asked. Adding it then marks that as paid, and Undo takes both back (`restoreDueDate`). It imports nothing either. "Add ready" leaves out payments without a category and possible repeats. For people in groups, an "Add to" row sends the payment on screen to a group instead, with that group's categories, merchants and possible repeats (`useGroupForReview`); it is saved as paid by the user and split equally. Every payment starts as personal. Edit opens the normal form with the same choices, for another split. Load a group's data without putting anything from a message, such as its amount or date, in the request.
- Google Play needs its SMS permission form and a video before a release with this.

### Web pages

`docs/` has the privacy policy and the page about deleting an account, plain HTML that GitHub Pages serves from `develop` at https://aniketdev.github.io/expense-manager/. Google Play links to both, so don't move them. Update the privacy policy, and its date, whenever the app stores something new, sends data to another company, or changes what deleting an account does.

### Path Aliases

`@/*` → `src/*` and `@/assets/*` → `assets/*` (configured in `tsconfig.json`). Use these everywhere — no relative `../` imports across feature boundaries.

### Forms

Adding and editing expenses, personal and group, setting a personal budget and recording a group payment use `AmountFormScreen` (`src/components/amount-form-screen.tsx`): the amount with its own keypad (sums in `src/utils/calculator.ts`), with fields such as `MerchantNoteFields` and `CategoryField` below. Other forms use `FormScreen`. The tab bar's + always adds an expense: `AddExpense` (`src/components/add-expense.tsx`) shows `ExpenseForm` or `GroupExpenseForm`, and its "Add to" row switches between Personal and the user's groups, carrying the amount, merchant, note, date and category (by name) over as an `ExpenseDraft`. People without groups don't see the row. Both edit screens show the same row through `EditExpense` (`src/components/edit-expense.tsx`), where choosing another place moves the expense: a new one is saved there with the full amount, then the old one is deleted, so a failure leaves two and never none. Only someone who both added and paid for a group expense can move it. The note is the `title` column. The optional `merchant` is where it was paid; `MerchantNoteFields` suggests ones used before (`useKnownMerchants`), and choosing one also picks its category. Merchants are compared with `merchantKey()`, and lists name an expense with `describeExpense()` (merchant, else note, else category), both in `src/utils/merchant.ts`. Main buttons are `RaisedButton`. On amount forms it is grey (`isMuted`) until everything is filled in, and its label says what to do next ("Enter an amount", then the form's `missing`, such as "Choose a category"); pressing it goes there, so never disable it. Phones too short for the usual layout get smaller spacing (`COMPACT_SCREEN`; read it with `useCompactForm()`), and a form with rows of its own gives their `extraHeight`. Expense forms list the most used categories of the last 90 days first (`useCategories(true)`, `orderByUse`), unless someone has dragged them into their own order. In a group, who paid and the split are one line that opens; it starts open for an expense not split equally between everyone, and opens if the split is wrong on saving. A new expense offers recent ones above the keypad (`RepeatRow`, from `use-recent-expenses.ts`; a group's also fill in how they were split, but not who paid) until an amount is typed. The form is compact where that makes room for them (`ROOMY_REPEAT_SCREEN`), and screens too short even then (`REPEAT_SCREEN`) leave them out. "Repeat this payment" on both edit screens opens `add-planned.tsx` filled in; a planned group payment doesn't keep the split. Expense forms ask before closing with changes through `useConfirmDiscard`; close them after saving or deleting with the function it returns, not `router.back()`.

Use **React Hook Form + Zod** for all form screens, with `FormInput` (`src/components/ui/FormInput.tsx`) for text fields. Schema validation goes in the same file as the screen or in a co-located `schema.ts`.
