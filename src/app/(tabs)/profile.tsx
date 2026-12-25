import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import type { Theme } from '@/constants/theme';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useTheme } from '@/hooks/use-theme';
import { powersync } from '@/powersync/database';
import { supabase } from '@/utils/supabase';

export default function Profile() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const { session } = useAuthContext();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const name = session?.user.user_metadata.display_name;

  async function handleSignOut() {
    // Signing out clears the phone's copy, so changes not yet uploaded would be lost.
    const { count } = await powersync.getUploadQueueStats();
    if (count > 0) {
      Alert.alert(
        'Some changes are not saved to your account yet',
        `${count} ${count === 1 ? 'change' : 'changes'} made on this phone ${count === 1 ? 'has' : 'have'} not reached your account, usually because you are offline. If you sign out now, ${count === 1 ? 'it' : 'they'} will be lost.`,
        [
          { text: 'Stay signed in', style: 'cancel' },
          { text: 'Sign out anyway', style: 'destructive', onPress: signOut },
        ],
      );
      return;
    }
    await signOut();
  }

  async function signOut() {
    setIsSigningOut(true);
    // The default scope would also sign the user out on their other devices.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    setIsSigningOut(false);
    if (error) Alert.alert('Could not sign out', error.message);
  }

  if (!session) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ThemedText style={styles.title}>Profile</ThemedText>

        <View style={styles.card}>
          <View style={styles.avatar}>
            <MaterialIcons name="smartphone" size={30} color={theme.iconAccent} />
          </View>
          <View style={styles.info}>
            <ThemedText style={styles.name}>Using without an account</ThemedText>
            <ThemedText style={styles.email}>
              Your expenses are saved only on this phone and work offline. Nothing is sent anywhere.
            </ThemedText>
          </View>
        </View>

        <ThemedText style={styles.note}>
          Sign in or create an account to keep your expenses safe if you lose or change your phone,
          and to share expenses in groups. What you have recorded here moves into your account.
        </ThemedText>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.push('/login')}
          accessibilityRole="button"
        >
          <MaterialIcons name="login" size={20} color={theme.onPrimary} />
          <ThemedText style={styles.primaryText}>Sign in</ThemedText>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.push('/signup')}
          accessibilityRole="button"
        >
          <ThemedText style={styles.secondaryText}>Create an account</ThemedText>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ThemedText style={styles.title}>Profile</ThemedText>

      <View style={styles.card}>
        <View style={styles.avatar}>
          <MaterialIcons name="person" size={32} color={theme.iconAccent} />
        </View>
        <View style={styles.info}>
          {name && (
            <ThemedText style={styles.name} numberOfLines={1}>
              {name}
            </ThemedText>
          )}
          <ThemedText style={styles.email} numberOfLines={1}>
            {session?.user.email}
          </ThemedText>
        </View>
      </View>

      <TouchableOpacity
        style={styles.signOut}
        onPress={handleSignOut}
        disabled={isSigningOut}
        accessibilityRole="button"
        accessibilityLabel="Sign Out"
      >
        {isSigningOut ? (
          <ActivityIndicator color={theme.error} />
        ) : (
          <>
            <MaterialIcons name="logout" size={20} color={theme.error} />
            <ThemedText style={styles.signOutText}>Sign Out</ThemedText>
          </>
        )}
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      padding: 24,
      gap: 24,
      backgroundColor: theme.background,
    },
    title: {
      fontSize: 24,
      fontWeight: '700',
      letterSpacing: -0.5,
    },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      padding: 20,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.surfaceContainerHigh,
      backgroundColor: theme.backgroundCard,
    },
    avatar: {
      width: 56,
      height: 56,
      borderRadius: 28,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: theme.backgroundElement,
    },
    info: {
      flex: 1,
      gap: 2,
    },
    name: {
      fontSize: 18,
      fontWeight: '600',
    },
    email: {
      fontSize: 14,
      color: theme.textSecondary,
    },
    note: {
      fontSize: 14,
      lineHeight: 20,
      color: theme.textSecondary,
    },
    primaryButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      height: 52,
      borderRadius: 16,
      backgroundColor: theme.primary,
    },
    primaryText: {
      fontWeight: '700',
      color: theme.onPrimary,
    },
    secondaryButton: {
      alignItems: 'center',
      justifyContent: 'center',
      height: 52,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.primary,
    },
    secondaryText: {
      fontWeight: '700',
      color: theme.primary,
    },
    signOut: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      height: 52,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.error,
    },
    signOutText: {
      fontWeight: '600',
      color: theme.error,
    },
  });
