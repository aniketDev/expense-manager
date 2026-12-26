import { useRouter } from 'expo-router';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { GroupBalance } from '@/components/group-balance';
import { GroupInvites } from '@/components/group-invites';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { SectionHeader } from '@/components/ui/SectionHeader';
import type { Theme } from '@/constants/theme';
import type { GroupSummary } from '@/hooks/use-groups';
import { useLiveReload } from '@/hooks/use-live-reload';
import { useTheme } from '@/hooks/use-theme';
import { formatMemberCount } from '@/utils/group';

const COUNT = 2;

type Props = {
  /** Newest first; `null` until they load. */
  groups: GroupSummary[] | null;
  error: string | null;
  reload: () => Promise<void>;
};

/**
 * Home's groups: invitations, then groups with what the user owes or is owed, with settled ones last.
 * Needs a signed-in user. Shows no list when there are no groups; the Groups tab explains how to
 * start one.
 */
export function HomeGroups({ groups, error, reload }: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  // Row-level security sends only changes to the user's own groups.
  useLiveReload(
    'home',
    [
      { table: 'groups' },
      { table: 'group_members' },
      { table: 'group_expenses' },
      { table: 'group_settlements' },
    ],
    reload,
  );

  const shown = [...(groups ?? [])]
    .sort((a, b) => Number(b.balance !== 0) - Number(a.balance !== 0))
    .slice(0, COUNT);

  return (
    <>
      <GroupInvites onJoined={reload} />

      {shown.length > 0 && (
        <View>
          <SectionHeader title="Your groups" onSeeAll={() => router.navigate('/groups')} />
          {shown.map(({ id, name, members, balance }) => (
            <TouchableOpacity
              key={id}
              style={styles.row}
              onPress={() => router.push(`/group/${id}`)}
              accessibilityRole="button"
            >
              <View style={styles.icon}>
                <Icon name="groups" size={24} color={theme.onSecondaryContainer} />
              </View>
              <View style={styles.info}>
                <ThemedText style={styles.name} numberOfLines={1}>
                  {name}
                </ThemedText>
                <ThemedText style={styles.detail}>{formatMemberCount(members.length)}</ThemedText>
              </View>
              <GroupBalance balance={balance} isAmountFirst />
            </TouchableOpacity>
          ))}
        </View>
      )}

      {!groups && error && (
        <TouchableOpacity style={styles.retry} onPress={reload} accessibilityRole="button">
          <ThemedText style={styles.detail}>
            Could not load your groups. Tap to try again.
          </ThemedText>
        </TouchableOpacity>
      )}
    </>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      minHeight: 64,
      paddingVertical: 8,
      borderTopWidth: 1,
      borderTopColor: theme.surfaceContainerHigh,
    },
    icon: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.secondaryContainer,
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
    retry: {
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
