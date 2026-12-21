import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ModalLoadState } from '@/components/modal-load-state';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/Avatar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import type { Theme } from '@/constants/theme';
import { useGroup } from '@/hooks/use-groups';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/utils/format';
import { budgetLabel, formatMemberCount } from '@/utils/group';

/** How many members the group screen lists before "See all". */
const MEMBERS_SHOWN = 4;

export default function GroupDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();
  const styles = createStyles(theme);
  const { group, error, reload, userId, isOwner } = useGroup(id);

  if (!group) {
    return <ModalLoadState title="Group" error={error} onRetry={reload} backIcon="arrow-back" />;
  }

  const openMembers = () => router.push(`/group/${id}/members`);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={group.name}
        rightIcon={isOwner ? 'edit' : undefined}
        rightLabel="Edit group"
        onRightPress={() => router.push(`/group/${id}/edit`)}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.budgetCard}>
          {group.budget_amount ? (
            <>
              <ThemedText style={styles.budgetLabel}>{budgetLabel(group.budget_period)}</ThemedText>
              <ThemedText style={styles.budgetAmount}>
                {formatCurrency(group.budget_amount, 0)}
              </ThemedText>
            </>
          ) : (
            <>
              <ThemedText style={styles.budgetLabel}>No group budget</ThemedText>
              {isOwner && (
                <TouchableOpacity
                  onPress={() => router.push(`/group/${id}/edit`)}
                  accessibilityRole="button"
                >
                  <ThemedText style={styles.budgetAction}>Set a budget</ThemedText>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>

        <View style={styles.sectionHeader}>
          <ThemedText style={styles.sectionTitle}>
            {formatMemberCount(group.members.length)}
          </ThemedText>
          <TouchableOpacity onPress={openMembers} accessibilityRole="button" hitSlop={12}>
            <ThemedText style={styles.sectionAction}>{isOwner ? 'Manage' : 'See all'}</ThemedText>
          </TouchableOpacity>
        </View>
        <View style={styles.card}>
          {group.members.slice(0, MEMBERS_SHOWN).map((member) => {
            const isYou = member.user_id === userId;
            return (
              <View key={member.id} style={styles.memberRow}>
                <Avatar name={member.display_name} isYou={isYou} />
                <ThemedText style={styles.memberName} numberOfLines={1}>
                  {member.display_name}
                  {isYou && <ThemedText style={styles.muted}> (you)</ThemedText>}
                </ThemedText>
              </View>
            );
          })}
          {group.members.length > MEMBERS_SHOWN && (
            <TouchableOpacity onPress={openMembers} accessibilityRole="button">
              <ThemedText style={styles.sectionAction}>
                and {group.members.length - MEMBERS_SHOWN} more
              </ThemedText>
            </TouchableOpacity>
          )}
        </View>

        <ThemedText style={styles.sectionTitle}>Expenses</ThemedText>
        <View style={[styles.card, styles.empty]}>
          <MaterialIcons name="receipt-long" size={32} color={theme.textSecondary} />
          <ThemedText style={styles.muted}>No group expenses yet.</ThemedText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      padding: 20,
      paddingBottom: 40,
      gap: 16,
    },
    budgetCard: {
      padding: 24,
      gap: 4,
      borderRadius: 24,
      backgroundColor: theme.primaryContainer,
    },
    budgetLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.primaryLight,
    },
    budgetAmount: {
      fontSize: 32,
      lineHeight: 40,
      fontWeight: '700',
      color: theme.onPrimary,
    },
    budgetAction: {
      marginTop: 8,
      fontSize: 15,
      fontWeight: '700',
      color: theme.secondaryContainer,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 8,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '700',
    },
    sectionAction: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.secondary,
    },
    card: {
      padding: 16,
      gap: 14,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.surfaceContainerHigh,
      backgroundColor: theme.backgroundCard,
    },
    memberRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    memberName: {
      flex: 1,
      fontSize: 16,
      fontWeight: '600',
    },
    muted: {
      color: theme.textSecondary,
    },
    empty: {
      alignItems: 'center',
      paddingVertical: 28,
      gap: 8,
    },
  });
