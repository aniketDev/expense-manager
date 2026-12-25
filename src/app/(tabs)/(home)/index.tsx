import { GroupInvites } from '@/components/group-invites';
import { PersonalHomeSection } from '@/components/personal-home-section';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/Avatar';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { APP_NAME } from '@/constants/brand';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useGroups } from '@/hooks/use-groups';
import { useLiveReload } from '@/hooks/use-live-reload';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/utils/format';
import { budgetLabel, formatMemberCount } from '@/utils/group';
import { spentLabel } from '@/utils/group-spending';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Theme } from '@/constants/theme';

export default function Dashboard() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const { session } = useAuthContext();
  const { groups, error: groupsError, reload: reloadGroups } = useGroups();
  // Row-level security sends only changes to the user's own groups.
  useLiveReload(
    session ? 'home' : null,
    [{ table: 'groups' }, { table: 'group_members' }, { table: 'group_expenses' }],
    reloadGroups,
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <ThemedText style={styles.title}>{APP_NAME}</ThemedText>
          <TouchableOpacity
            style={styles.profileButton}
            onPress={() => router.navigate('/profile')}
            accessibilityRole="button"
            accessibilityLabel="Profile"
          >
            <MaterialIcons name="person" size={24} color={theme.text} />
          </TouchableOpacity>
        </View>

        <PersonalHomeSection />

        <View style={styles.groupsHeader}>
          <ThemedText style={styles.groupsTitle}>My Groups</ThemedText>
        </View>

        {session && <GroupInvites onJoined={reloadGroups} />}

        {!session ? (
          <View style={[styles.groupCard, styles.emptyCard]}>
            <MaterialIcons name="groups" size={32} color={theme.iconAccent} />
            <ThemedText style={styles.groupName}>Share expenses with others</ThemedText>
            <ThemedText style={styles.groupsMessage}>
              Sign in to create groups, split costs with housemates or friends on a trip, and keep
              your expenses safe in your account.
            </ThemedText>
            <TouchableOpacity
              style={styles.signInButton}
              onPress={() => router.push('/login')}
              accessibilityRole="button"
            >
              <ThemedText style={styles.signInText}>Sign in</ThemedText>
            </TouchableOpacity>
          </View>
        ) : !groups ? (
          groupsError ? (
            <TouchableOpacity onPress={reloadGroups} accessibilityRole="button">
              <ThemedText style={styles.groupsMessage}>
                Could not load your groups. Tap to try again.
              </ThemedText>
            </TouchableOpacity>
          ) : (
            <ActivityIndicator color={theme.primary} />
          )
        ) : groups.length === 0 ? (
          <View style={[styles.groupCard, styles.emptyCard]}>
            <MaterialIcons name="groups" size={32} color={theme.iconAccent} />
            <ThemedText style={styles.groupName}>No groups yet</ThemedText>
            <ThemedText style={styles.groupsMessage}>
              Create a group to share costs with housemates or friends on a trip.
            </ThemedText>
          </View>
        ) : (
          groups.map((group) => (
            <TouchableOpacity
              key={group.id}
              style={styles.groupCard}
              onPress={() => router.push(`/group/${group.id}`)}
              accessibilityRole="button"
            >
              <View style={styles.groupCardHeader}>
                <View style={styles.groupIconContainer}>
                  <MaterialIcons name="groups" size={24} color={theme.iconAccent} />
                </View>
                <View style={styles.groupInfo}>
                  <ThemedText style={styles.groupName} numberOfLines={1}>
                    {group.name}
                  </ThemedText>
                  <View style={styles.avatarStack}>
                    {group.members.slice(0, 3).map((member, index) => (
                      <View
                        key={member.id}
                        style={[styles.avatarRing, index > 0 && styles.avatarOverlap]}
                      >
                        <Avatar
                          name={member.display_name}
                          size={24}
                          isYou={member.user_id === session?.user.id}
                        />
                      </View>
                    ))}
                    <ThemedText style={styles.groupProgressText}>
                      {formatMemberCount(group.members.length)}
                    </ThemedText>
                  </View>
                </View>
                <View style={styles.groupAmountContainer}>
                  <ThemedText style={styles.groupAmount}>{formatCurrency(group.spent)}</ThemedText>
                  <ThemedText style={styles.groupProgressText}>
                    {spentLabel(group.budget_period)}
                  </ThemedText>
                </View>
              </View>
              {group.budget_amount ? (
                <View style={styles.groupProgressContainer}>
                  <View style={styles.groupProgressHeader}>
                    <ThemedText style={styles.groupProgressText}>
                      {budgetLabel(group.budget_period)} {formatCurrency(group.budget_amount, 0)}
                    </ThemedText>
                    <ThemedText style={styles.groupProgressText}>
                      {Math.round((group.spent / group.budget_amount) * 100)}%
                    </ThemedText>
                  </View>
                  <ProgressBar
                    percent={(group.spent / group.budget_amount) * 100}
                    color={
                      group.spent > group.budget_amount ? theme.error : theme.progressFillGroup
                    }
                    trackColor={theme.progressBackgroundGroup}
                  />
                </View>
              ) : null}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {session && (
        <TouchableOpacity
          style={styles.fab}
          activeOpacity={0.8}
          onPress={() => router.push('/create-group')}
          accessibilityRole="button"
          accessibilityLabel="Create group"
        >
          <MaterialIcons name="add" size={28} color={theme.onPrimary} />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.background,
    },
    container: {
      padding: 24,
      // Room to scroll everything above the floating Create group button.
      paddingBottom: 180,
      gap: 24,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    title: {
      fontSize: 24,
      color: theme.text,
      fontWeight: '700',
      letterSpacing: -0.5,
    },
    profileButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme.backgroundCard,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 8,
      elevation: 2,
    },
    groupsHeader: {
      marginTop: 8,
      marginBottom: 8,
    },
    groupsTitle: {
      fontSize: 20,
      color: theme.text,
      fontWeight: '600',
      letterSpacing: -0.5,
    },
    groupCard: {
      backgroundColor: theme.backgroundCard,
      borderRadius: 16,
      padding: 20,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.04,
      shadowRadius: 12,
      elevation: 2,
      marginBottom: 16,
      gap: 16,
    },
    groupCardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    groupIconContainer: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: theme.backgroundElement,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 16,
    },
    groupInfo: {
      flex: 1,
      gap: 8,
    },
    groupName: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.text,
    },
    avatarStack: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    avatarRing: {
      borderRadius: 14,
      borderWidth: 2,
      borderColor: theme.backgroundCard,
    },
    avatarOverlap: {
      marginLeft: -8,
    },
    groupAmountContainer: {
      alignItems: 'flex-end',
      justifyContent: 'center',
    },
    groupAmount: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.text,
    },
    groupProgressContainer: {
      gap: 8,
    },
    groupProgressHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    groupProgressText: {
      fontSize: 12,
      color: theme.textSecondary,
      fontWeight: '500',
    },
    emptyCard: {
      alignItems: 'center',
      gap: 8,
    },
    signInButton: {
      marginTop: 8,
      paddingHorizontal: 24,
      paddingVertical: 12,
      borderRadius: 999,
      backgroundColor: theme.primary,
    },
    signInText: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.onPrimary,
    },
    groupsMessage: {
      fontSize: 14,
      textAlign: 'center',
      color: theme.textSecondary,
    },
    fab: {
      position: 'absolute',
      bottom: 100,
      right: 24,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: theme.primary,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 12,
      elevation: 6,
    },
  });
