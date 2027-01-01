import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ModalLoadState } from '@/components/modal-load-state';
import { ThemedText } from '@/components/themed-text';
import { Avatar } from '@/components/ui/Avatar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import type { Theme } from '@/constants/theme';
import { useGroup, type GroupMember } from '@/hooks/use-groups';
import { useTheme } from '@/hooks/use-theme';
import { showDialog } from '@/utils/dialog';
import { supabase } from '@/utils/supabase';

/** Whether a member has joined with their account, is invited by email, or neither. */
function memberStatus({ user_id, email, invite_declined }: GroupMember) {
  if (user_id) return 'Joined';
  if (!email) return null;
  return invite_declined ? 'Not joined' : 'Invited';
}

export default function GroupMembers() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();
  const styles = createStyles(theme);
  const { group, error, reload, userId, isOwner } = useGroup(id);

  if (!group) {
    return <ModalLoadState title="Members" error={error} onRetry={reload} backIcon="back" />;
  }

  function confirmLeave() {
    showDialog(
      `Leave ${group!.name}?`,
      'The group disappears for you. Your expenses, shares and balance stay in it under your name, so its totals don’t change.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase.rpc('leave_group', { p_group_id: id });
            if (error) showDialog('Could not leave the group', error.message);
            else router.dismissTo('/groups');
          },
        },
      ],
      { picture: 'alert' },
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title="Members"
        rightIcon={isOwner ? 'person-add' : undefined}
        rightLabel="Add member"
        onRightPress={() => router.push(`/group/${id}/member`)}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {group.members.map((member) => {
          const isYou = member.user_id === userId;
          const isCreator = member.user_id === group.created_by;
          // Only people without an account are edited here; the rest manage their own details.
          const canEdit = isOwner && !member.user_id;
          const details = [isCreator ? 'Created the group' : memberStatus(member), member.email]
            .filter(Boolean)
            .join(' · ');

          return (
            <TouchableOpacity
              key={member.id}
              style={styles.row}
              disabled={!canEdit}
              onPress={() =>
                router.push({
                  pathname: '/group/[id]/member',
                  params: { id, memberId: member.id },
                })
              }
              accessibilityRole={canEdit ? 'button' : undefined}
              accessibilityHint={canEdit ? 'Edit or remove this member' : undefined}
            >
              <Avatar name={member.display_name} isYou={isYou} size={44} />
              <View style={styles.text}>
                <ThemedText style={styles.name} numberOfLines={1}>
                  {member.display_name}
                  {isYou && <ThemedText style={styles.muted}> (you)</ThemedText>}
                </ThemedText>
                {details !== '' && (
                  <ThemedText style={[styles.details, styles.muted]} numberOfLines={1}>
                    {details}
                  </ThemedText>
                )}
              </View>
              {canEdit && <Icon name="chevron-right" size={24} color={theme.textSecondary} />}
            </TouchableOpacity>
          );
        })}

        <ThemedText style={[styles.note, styles.muted]}>
          People added here don&apos;t need an account to share expenses.
        </ThemedText>

        {!isOwner && (
          <TouchableOpacity style={styles.leave} onPress={confirmLeave} accessibilityRole="button">
            <ThemedText style={styles.leaveText}>Leave group</ThemedText>
          </TouchableOpacity>
        )}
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
      paddingHorizontal: 20,
      paddingBottom: 40,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      minHeight: 68,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: theme.surfaceContainerHigh,
    },
    text: {
      flex: 1,
      gap: 2,
    },
    name: {
      fontSize: 17,
      lineHeight: 23,
    },
    details: {
      fontSize: 14,
      lineHeight: 19,
    },
    muted: {
      color: theme.textSecondary,
    },
    leave: {
      minHeight: 48,
      marginTop: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    leaveText: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.error,
    },
    note: {
      marginTop: 20,
      fontSize: 14,
      textAlign: 'center',
    },
  });
