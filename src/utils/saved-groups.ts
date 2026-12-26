import AsyncStorage from '@react-native-async-storage/async-storage';

import type { GroupSummary } from '@/hooks/use-groups';
import { getCurrentMonth } from '@/utils/date';

const KEY = 'spendnest.groups';

type Saved = {
  userId: string;
  /** The month the groups were loaded in, as `YYYY-MM-01`. */
  month: string;
  groups: GroupSummary[];
};

/** The signed-in user, so that a slow load can't save their groups after they sign out. */
let currentUser: string | null = null;
let saved: Saved | null = null;

/**
 * Reads the groups kept on the phone, so that `getSavedGroups` has them. The app's first screen
 * waits for this: groups that arrive later push Home's other sections down.
 */
export async function restoreGroups(userId: string) {
  currentUser = userId;
  if (saved?.userId === userId) return;
  try {
    const text = await AsyncStorage.getItem(KEY);
    const stored: Saved | null = text ? JSON.parse(text) : null;
    // Groups that loaded in the meantime are newer.
    if (stored?.userId === userId && currentUser === userId && !saved) saved = stored;
  } catch {
    // They load from Supabase as usual.
  }
}

/** The groups last loaded for this user, or `null`. */
export function getSavedGroups(userId: string | undefined): GroupSummary[] | null {
  if (!saved || saved.userId !== userId) return null;
  if (saved.month === getCurrentMonth()) return saved.groups;
  // Monthly budgets have started again since.
  return saved.groups.map((group) =>
    group.budget_period === 'monthly' ? { ...group, spent: 0 } : group,
  );
}

export function saveGroups(userId: string, groups: GroupSummary[]) {
  if (userId !== currentUser) return;
  saved = { userId, month: getCurrentMonth(), groups };
  // Other people's email addresses aren't needed for lists, so they stay off the phone.
  const stored: Saved = {
    ...saved,
    groups: groups.map((group) => ({
      ...group,
      members: group.members.map((member) => ({ ...member, email: null })),
    })),
  };
  AsyncStorage.setItem(KEY, JSON.stringify(stored)).catch(() => {});
}

/** For signing out. */
export function forgetGroups() {
  currentUser = null;
  saved = null;
  AsyncStorage.removeItem(KEY).catch(() => {});
}
