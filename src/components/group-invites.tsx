import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { Theme } from '@/constants/theme';
import { useGroupInvites, type GroupInvite } from '@/hooks/use-group-invites';
import { useTheme } from '@/hooks/use-theme';
import { supabase } from '@/utils/supabase';

const NOT_AVAILABLE = 'P0002';

/** Invitations to join groups, each with Join and Decline. Shows nothing when there are none. */
export function GroupInvites({ onJoined }: { onJoined: () => void }) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const { invites, reload } = useGroupInvites();
  // The invitation being answered, so its buttons can show progress.
  const [answering, setAnswering] = useState<string | null>(null);

  async function respond(invite: GroupInvite, accept: boolean) {
    setAnswering(invite.member_id);
    const { error } = await supabase.rpc('respond_to_group_invite', {
      p_member_id: invite.member_id,
      p_accept: accept,
    });
    setAnswering(null);
    reload();

    if (error) {
      Alert.alert(
        accept ? 'Could not join the group' : 'Could not decline the invitation',
        error.code === NOT_AVAILABLE
          ? 'This invitation is no longer available. The group may have changed or removed it.'
          : error.message,
      );
      return;
    }
    if (accept) {
      onJoined();
      router.push(`/group/${invite.group_id}`);
    }
  }

  function confirmDecline(invite: GroupInvite) {
    Alert.alert(
      `Decline ${invite.group_name}?`,
      `${invite.invited_by} won't be able to invite you to it again unless they change your email.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Decline', style: 'destructive', onPress: () => respond(invite, false) },
      ],
    );
  }

  if (invites.length === 0) return null;

  return (
    <View style={styles.list}>
      {invites.map((invite) => {
        const isAnswering = answering === invite.member_id;
        return (
          <View key={invite.member_id} style={styles.card}>
            <View style={styles.top}>
              <View style={styles.icon}>
                <MaterialIcons name="group-add" size={22} color={theme.secondary} />
              </View>
              <View style={styles.text}>
                <ThemedText style={styles.title}>
                  {invite.invited_by} added you to {invite.group_name}
                </ThemedText>
                <ThemedText style={styles.muted}>
                  Join to see and add its expenses. Its members will see your name.
                </ThemedText>
              </View>
            </View>
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.button, styles.decline]}
                onPress={() => confirmDecline(invite)}
                disabled={answering !== null}
                accessibilityRole="button"
                accessibilityLabel={`Decline ${invite.group_name}`}
              >
                <ThemedText style={styles.declineText}>Decline</ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.join]}
                onPress={() => respond(invite, true)}
                disabled={answering !== null}
                accessibilityRole="button"
                accessibilityLabel={`Join ${invite.group_name}`}
              >
                {isAnswering ? (
                  <ActivityIndicator color={theme.onPrimary} />
                ) : (
                  <ThemedText style={styles.joinText}>Join</ThemedText>
                )}
              </TouchableOpacity>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    list: {
      gap: 12,
    },
    card: {
      gap: 16,
      padding: 16,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.secondary,
      backgroundColor: theme.backgroundCard,
    },
    top: {
      flexDirection: 'row',
      gap: 12,
    },
    icon: {
      width: 40,
      height: 40,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: theme.secondaryContainer + '66',
    },
    text: {
      flex: 1,
      gap: 4,
    },
    title: {
      fontSize: 16,
      fontWeight: '700',
    },
    muted: {
      fontSize: 13,
      color: theme.textSecondary,
    },
    actions: {
      flexDirection: 'row',
      gap: 12,
    },
    button: {
      flex: 1,
      height: 44,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
    },
    decline: {
      borderWidth: 1,
      borderColor: theme.surfaceContainerHigh,
    },
    declineText: {
      fontWeight: '600',
    },
    join: {
      backgroundColor: theme.primary,
    },
    joinText: {
      fontWeight: '700',
      color: theme.onPrimary,
    },
  });
