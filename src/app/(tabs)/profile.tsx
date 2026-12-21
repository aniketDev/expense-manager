import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import type { Theme } from '@/constants/theme';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useTheme } from '@/hooks/use-theme';
import { supabase } from '@/utils/supabase';

export default function Profile() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const { session } = useAuthContext();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const name = session?.user.user_metadata.display_name;

  async function handleSignOut() {
    setIsSigningOut(true);
    // The default scope would also sign the user out on their other devices.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    setIsSigningOut(false);
    if (error) Alert.alert('Could not sign out', error.message);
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
