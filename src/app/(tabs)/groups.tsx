import { useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BirdScene } from '@/components/bird-scene';
import { GroupBalance } from '@/components/group-balance';
import { GroupInvites } from '@/components/group-invites';
import { Icon } from '@/components/icon';
import { useTabBarSpace } from '@/components/tab-bar';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/Avatar';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { RaisedButton } from '@/components/ui/RaisedButton';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Fonts, type Theme } from '@/constants/theme';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useGroups } from '@/hooks/use-groups';
import { useLiveReload } from '@/hooks/use-live-reload';
import { useTheme } from '@/hooks/use-theme';
import { describeBudget, getBudgetBarColor } from '@/utils/budget';
import { formatCurrency } from '@/utils/format';
import { formatMemberCount } from '@/utils/group';

const AVATARS_SHOWN = 4;

export default function Groups() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const tabBarSpace = useTabBarSpace();
  const { session } = useAuthContext();
  const { groups, error: groupsError, reload: reloadGroups } = useGroups();
  // Row-level security sends only changes to the user's own groups.
  useLiveReload(
    session ? 'groups' : null,
    [
      { table: 'groups' },
      { table: 'group_members' },
      { table: 'group_expenses' },
      { table: 'group_settlements' },
    ],
    reloadGroups,
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title="Groups"
        isTab
        // Without groups, the button below creates the first one.
        rightContent={
          session && groups?.length ? (
            <TouchableOpacity
              style={styles.newGroup}
              onPress={() => router.push('/create-group')}
              accessibilityRole="button"
            >
              <Icon name="add" size={20} strokeWidth={2.2} color={theme.onSecondaryContainer} />
              <ThemedText style={styles.newGroupText}>New group</ThemedText>
            </TouchableOpacity>
          ) : undefined
        }
      />
      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: tabBarSpace }]}
        showsVerticalScrollIndicator={false}
      >
        {session && <GroupInvites onJoined={reloadGroups} />}

        {!session ? (
          <EmptyCard
            title="Share expenses with others"
            text="Sign in to create groups, split costs with housemates or friends on a trip, and keep your expenses safe in your account."
            action="Sign in"
            onPress={() => router.push('/login')}
          />
        ) : !groups ? (
          groupsError ? (
            <TouchableOpacity
              style={styles.retry}
              onPress={reloadGroups}
              accessibilityRole="button"
            >
              <ThemedText style={styles.muted}>
                Could not load your groups. Tap to try again.
              </ThemedText>
            </TouchableOpacity>
          ) : (
            <ActivityIndicator color={theme.accent} />
          )
        ) : groups.length === 0 ? (
          <EmptyCard
            title="No groups yet"
            text="Create a group to share costs with housemates or friends on a trip."
            action="Create a group"
            onPress={() => router.push('/create-group')}
          />
        ) : (
          groups.map(({ id, name, members, spent, balance, budget_amount, budget_period }) => (
            <TouchableOpacity
              key={id}
              style={styles.card}
              onPress={() => router.push(`/group/${id}`)}
              accessibilityRole="button"
            >
              <View style={styles.top}>
                <View style={styles.info}>
                  <ThemedText style={styles.name} numberOfLines={1}>
                    {name}
                  </ThemedText>
                  <View style={styles.members}>
                    {members.slice(0, AVATARS_SHOWN).map((member, index) => (
                      <View
                        key={member.id}
                        style={[styles.avatarRing, index > 0 && styles.avatarOverlap]}
                      >
                        <Avatar
                          name={member.display_name}
                          size={30}
                          isYou={member.user_id === session.user.id}
                        />
                      </View>
                    ))}
                    <ThemedText style={[styles.muted, styles.count]}>
                      {formatMemberCount(members.length)}
                    </ThemedText>
                  </View>
                </View>
                <GroupBalance balance={balance} />
              </View>

              <View style={styles.spending}>
                {budget_amount ? (
                  <ProgressBar
                    percent={(spent / budget_amount) * 100}
                    color={getBudgetBarColor(theme, spent, budget_amount)}
                  />
                ) : null}
                <View style={styles.line}>
                  <ThemedText style={styles.muted}>
                    {formatCurrency(spent)} spent{budget_period === 'monthly' ? ' this month' : ''}
                  </ThemedText>
                  {budget_amount ? (
                    <ThemedText style={[styles.muted, spent > budget_amount && styles.over]}>
                      {describeBudget(spent, budget_amount)}
                    </ThemedText>
                  ) : null}
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

type EmptyCardProps = { title: string; text: string; action: string; onPress: () => void };

function EmptyCard({ title, text, action, onPress }: EmptyCardProps) {
  const theme = useTheme();
  const styles = createStyles(theme);

  return (
    <>
      <View style={styles.empty}>
        <BirdScene scene="flock" />
        <ThemedText style={[styles.name, styles.onHero]}>{title}</ThemedText>
        <ThemedText style={[styles.emptyText, styles.onHero]}>{text}</ThemedText>
      </View>
      <RaisedButton label={action} onPress={onPress} />
    </>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.background,
    },
    newGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      minHeight: 44,
      marginRight: 4,
      paddingLeft: 12,
      paddingRight: 16,
      borderRadius: 22,
      backgroundColor: theme.secondaryContainer,
    },
    newGroupText: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.onSecondaryContainer,
    },
    container: {
      paddingHorizontal: 20,
      paddingTop: 8,
      gap: 16,
    },
    card: {
      gap: 16,
      padding: 20,
      borderRadius: 26,
      backgroundColor: theme.backgroundCard,
    },
    top: {
      flexDirection: 'row',
      gap: 12,
    },
    info: {
      flex: 1,
      gap: 6,
    },
    name: {
      fontFamily: Fonts.heading,
      fontSize: 21,
      lineHeight: 30,
      fontWeight: '600',
    },
    members: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    avatarRing: {
      borderRadius: 17,
      borderWidth: 2,
      borderColor: theme.backgroundCard,
    },
    avatarOverlap: {
      marginLeft: -5,
    },
    count: {
      marginLeft: 8,
    },
    spending: {
      gap: 8,
    },
    line: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 12,
    },
    muted: {
      fontSize: 14,
      lineHeight: 19,
      color: theme.textSecondary,
    },
    over: {
      fontWeight: '700',
      color: theme.error,
    },
    retry: {
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    empty: {
      alignItems: 'center',
      gap: 4,
      padding: 24,
      borderRadius: 26,
      backgroundColor: theme.hero,
    },
    emptyText: {
      textAlign: 'center',
      fontSize: 15,
      lineHeight: 22,
    },
    onHero: {
      color: theme.onHero,
    },
  });
