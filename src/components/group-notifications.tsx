import { useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SwitchRow } from '@/components/ui/SwitchRow';
import type { Theme } from '@/constants/theme';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useGroupNotifications, type NotificationKind } from '@/hooks/use-group-notifications';
import { useGroups } from '@/hooks/use-groups';
import { useTheme } from '@/hooks/use-theme';

const KINDS: { kind: NotificationKind; label: string; description: string }[] = [
  { kind: 'expenses', label: 'Expenses', description: 'New, or your share changed' },
  { kind: 'payments', label: 'Payments', description: 'Paid to you or by you' },
  { kind: 'budgets', label: 'Budgets', description: 'Nearly used or over' },
  { kind: 'invitations', label: 'Invitations', description: 'Someone asks you to join a group' },
];

type Props = {
  isBlocked: boolean;
  /** The phone hasn't allowed notifications yet, but can still ask. */
  canTurnOn: boolean;
  onTurnOn: () => void;
};

/** The parts of the Notifications page about groups. */
export function GroupNotifications({ isBlocked, canTurnOn, onTurnOn }: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const { session } = useAuthContext();
  const { settings, error, reload, changeKind, changeGroup } = useGroupNotifications();
  const { groups } = useGroups();

  if (!session || (canTurnOn && !isBlocked)) {
    return (
      <View>
        <SectionHeader title="From your groups" />
        <ThemedText style={styles.note}>
          {session
            ? 'Get a notification when someone adds an expense you share, records a payment with you, or the budget is nearly used.'
            : 'With an account you can share expenses in groups, and hear when someone adds one.'}
        </ThemedText>
        <TouchableOpacity
          style={styles.action}
          onPress={session ? onTurnOn : () => router.push('/login')}
          accessibilityRole="button"
        >
          <ThemedText style={styles.actionLabel}>
            {session ? 'Turn on notifications' : 'Sign in or create an account'}
          </ThemedText>
        </TouchableOpacity>
      </View>
    );
  }

  if (!settings) {
    return (
      <View>
        <SectionHeader title="From your groups" />
        {error ? (
          <TouchableOpacity style={styles.retry} onPress={reload} accessibilityRole="button">
            <ThemedText style={styles.note}>
              Could not load your choices. Tap to try again.
            </ThemedText>
          </TouchableOpacity>
        ) : (
          <ActivityIndicator color={theme.accent} />
        )}
      </View>
    );
  }

  return (
    <>
      <View style={isBlocked && styles.dimmed}>
        <SectionHeader title="From your groups" />
        <View style={styles.card}>
          {KINDS.map(({ kind, label, description }, index) => (
            <View key={kind} style={index > 0 && styles.divided}>
              <SwitchRow
                label={label}
                description={description}
                isOn={settings.kinds[kind]}
                onChange={(isOn) => changeKind(kind, isOn)}
                isDisabled={isBlocked}
              />
            </View>
          ))}
        </View>
      </View>

      {!!groups?.length && (
        <View style={isBlocked && styles.dimmed}>
          <SectionHeader title="Choose groups" />
          <View style={styles.card}>
            {groups.map(({ id, name }, index) => {
              const isOn = !settings.muted.includes(id);
              return (
                <View key={id} style={index > 0 && styles.divided}>
                  <SwitchRow
                    label={name}
                    description={isOn ? undefined : 'Muted'}
                    isOn={isOn}
                    onChange={(value) => changeGroup(id, value)}
                    isDisabled={isBlocked}
                  />
                </View>
              );
            })}
          </View>
        </View>
      )}
    </>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    note: {
      fontSize: 15,
      lineHeight: 22,
      color: theme.textSecondary,
    },
    action: {
      alignSelf: 'flex-start',
      minHeight: 48,
      justifyContent: 'center',
    },
    actionLabel: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.accent,
    },
    retry: {
      minHeight: 44,
      justifyContent: 'center',
    },
    dimmed: {
      opacity: 0.45,
    },
    card: {
      paddingHorizontal: 16,
      borderWidth: 1,
      borderRadius: 20,
      borderColor: theme.surfaceContainerHigh,
      backgroundColor: theme.backgroundCard,
    },
    divided: {
      borderTopWidth: 1,
      borderTopColor: theme.surfaceContainerHigh,
    },
  });
