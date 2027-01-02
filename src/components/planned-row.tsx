import { useRouter } from 'expo-router';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { CategoryIcon } from '@/components/category-icon';
import { GroupAvatar } from '@/components/group-avatar';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import type { Theme } from '@/constants/theme';
import type { Category, PlannedPayment } from '@/data/personal/types';
import { useAuthContext } from '@/hooks/use-auth-context';
import type { Group } from '@/hooks/use-groups';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { useTheme } from '@/hooks/use-theme';
import { formatDayLabel } from '@/utils/date';
import { showDialog } from '@/utils/dialog';
import { formatCurrency } from '@/utils/format';
import { describeDueDate, plannedName, REPEAT_LABELS } from '@/utils/planned';
import { nextDueDate, paymentsLeft } from '@/utils/repeat-dates';

type Props = {
  payment: PlannedPayment;
  /** The due date this row is about. */
  date: string;
  today: string;
  /** Whether it is the payment's oldest date, which has to be paid or skipped first. */
  isNext: boolean;
  /** The group it is for, once the groups have loaded. */
  group?: Group;
  /** Its category in that group, once loaded. */
  groupCategory?: Pick<Category, 'name' | 'icon'>;
  /** Whether its actions show. Leave out where pressing it does something else. */
  isOpen?: boolean;
  onPress: () => void;
};

/** One due date of a payment, and what can be done with it while open. */
export function PlannedRow({
  payment,
  date,
  today,
  isNext,
  group,
  groupCategory,
  isOpen,
  onPress,
}: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const store = usePersonalStore();
  const { session } = useAuthContext();
  const category = payment.category ?? groupCategory;
  const name = plannedName(payment, category);
  const isOverdue = date < today;
  const left = paymentsLeft({ ...payment, next_date: date });
  const details = [
    payment.repeat !== 'never' && REPEAT_LABELS[payment.repeat],
    payment.repeat !== 'never' && left !== null && (left > 1 ? `${left} left` : 'last one'),
    payment.group_id && (group?.name ?? 'Group'),
  ].filter(Boolean);

  async function skip() {
    const { error } = await store.finishDueDate(payment.id, date);
    if (error) showDialog('Could not skip payment', error.message);
  }

  function confirmSkip() {
    const next = nextDueDate(payment, date);
    showDialog(
      `Skip ${name}?`,
      `No expense is added. ${next ? `The next one is due ${formatDayLabel(next)}.` : 'Nothing more is due, so it is removed.'}`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Skip', onPress: skip },
      ],
    );
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.row}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={isOpen === undefined ? undefined : { expanded: isOpen }}
      >
        {category ? (
          <CategoryIcon name={category.icon} size={38} />
        ) : group ? (
          <GroupAvatar members={group.members} userId={session?.user.id} />
        ) : (
          <View style={styles.plainIcon}>
            <Icon
              name={payment.group_id ? 'groups' : 'calendar'}
              size={24}
              color={theme.textSecondary}
            />
          </View>
        )}
        <View style={styles.info}>
          <ThemedText style={styles.name} numberOfLines={1}>
            {name}
          </ThemedText>
          <ThemedText style={styles.detail} numberOfLines={1}>
            <ThemedText style={[styles.detail, isOverdue && styles.overdue]}>
              {describeDueDate(date, today)}
            </ThemedText>
            {details.map((detail) => ` · ${detail}`).join('')}
          </ThemedText>
        </View>
        <ThemedText style={styles.amount}>{formatCurrency(payment.amount)}</ThemedText>
      </TouchableOpacity>

      {isOpen && (
        <View style={styles.actions}>
          {isNext ? (
            <>
              <Action
                label="Paid"
                isMain
                hint="Opens the expense to check and save"
                onPress={() =>
                  router.push({
                    pathname: '/personal/pay-planned',
                    params: { id: payment.id, date },
                  })
                }
              />
              <Action label="Skip" onPress={confirmSkip} />
            </>
          ) : (
            <ThemedText style={styles.wait}>Pay or skip the earlier one first.</ThemedText>
          )}
          <Action
            label="Edit"
            onPress={() =>
              router.push({ pathname: '/personal/planned/[id]', params: { id: payment.id } })
            }
          />
        </View>
      )}
    </View>
  );
}

type ActionProps = { label: string; isMain?: boolean; hint?: string; onPress: () => void };

function Action({ label, isMain = false, hint, onPress }: ActionProps) {
  const theme = useTheme();
  const styles = createStyles(theme);

  return (
    <TouchableOpacity
      style={[styles.action, isMain && styles.mainAction]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint={hint}
    >
      <ThemedText style={[styles.actionText, isMain && { color: theme.onPrimary }]}>
        {label}
      </ThemedText>
    </TouchableOpacity>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      borderTopWidth: 1,
      borderTopColor: theme.surfaceContainerHigh,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      minHeight: 64,
      paddingVertical: 8,
    },
    plainIcon: {
      width: 38,
      height: 38,
      alignItems: 'center',
      justifyContent: 'center',
    },
    info: {
      flex: 1,
    },
    name: {
      fontSize: 17,
      lineHeight: 23,
    },
    detail: {
      fontSize: 14,
      lineHeight: 19,
      color: theme.textSecondary,
    },
    overdue: {
      fontWeight: '600',
      color: theme.error,
    },
    amount: {
      fontSize: 17,
      fontWeight: '600',
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      // In line with the name.
      paddingLeft: 52,
      paddingBottom: 12,
    },
    action: {
      minHeight: 44,
      paddingHorizontal: 18,
      justifyContent: 'center',
      borderRadius: 14,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.backgroundCard,
    },
    mainAction: {
      borderColor: theme.primary,
      backgroundColor: theme.primary,
    },
    actionText: {
      fontSize: 15,
      fontWeight: '700',
    },
    wait: {
      flex: 1,
      fontSize: 14,
      lineHeight: 19,
      color: theme.textSecondary,
    },
  });
