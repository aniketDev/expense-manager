import { useState } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { useBudgets, type Budget } from '@/hooks/use-budgets';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { useTheme } from '@/hooks/use-theme';
import { addMonths, parseDateString } from '@/utils/date';
import { showDialog } from '@/utils/dialog';

type Props = {
  /** As `YYYY-MM-01`. */
  month: string;
  /** The month's; `null` until they load. */
  budgets: Budget[] | null;
  onCopied: () => void;
};

/** Offers last month's budgets for a month that has none yet. Shows nothing otherwise. */
export function CopyBudgets({ month, budgets, onCopied }: Props) {
  const theme = useTheme();
  const store = usePersonalStore();
  const previousMonth = addMonths(month, -1);
  const { budgets: previous } = useBudgets(previousMonth);
  const [isCopying, setIsCopying] = useState(false);

  if (budgets?.length !== 0 || !previous?.length) return null;

  async function copy() {
    if (!previous) return;
    setIsCopying(true);
    const { error } = await store.copyBudgets(month, previous);
    setIsCopying(false);
    if (error) showDialog('Could not copy budgets', error.message);
    onCopied();
  }

  const name = parseDateString(previousMonth).toLocaleDateString(undefined, { month: 'long' });

  return (
    <TouchableOpacity
      style={[styles.button, { backgroundColor: theme.secondaryContainer }]}
      onPress={copy}
      disabled={isCopying}
      accessibilityRole="button"
      accessibilityState={{ busy: isCopying }}
    >
      <Icon name="copy" size={20} color={theme.onSecondaryContainer} />
      <ThemedText style={[styles.text, { color: theme.onSecondaryContainer }]}>
        {isCopying ? 'Copying…' : `Use ${name}’s budgets`}
      </ThemedText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 19,
  },
  text: {
    fontSize: 16,
    fontWeight: '700',
  },
});
