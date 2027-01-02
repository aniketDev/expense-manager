import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BirdScene } from '@/components/bird-scene';
import { SyncStatus } from '@/components/sync-status';
import { ThemedText } from '@/components/themed-text';
import { BirdAvatar } from '@/components/ui/BirdAvatar';
import { LinkRow } from '@/components/ui/LinkRow';
import { RaisedButton } from '@/components/ui/RaisedButton';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Fonts, type Theme } from '@/constants/theme';
import { APPEARANCES, useAppearance } from '@/hooks/use-appearance';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useBankMessages } from '@/hooks/use-bank-messages';
import { usePersonalSync } from '@/hooks/use-personal-sync';
import { useTheme } from '@/hooks/use-theme';
import { powersync } from '@/powersync/database';
import { describeAppVersion } from '@/utils/app-version';
import { showDialog } from '@/utils/dialog';
import { openPrivacyPolicy } from '@/utils/privacy-policy';
import { supabase } from '@/utils/supabase';

export default function Profile() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const { session } = useAuthContext();
  const { guestDataLeft, addGuestData } = usePersonalSync();
  const { isAvailable: canReadMessages } = useBankMessages();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const guestExpenses = guestDataLeft?.expenses ?? 0;
  const guestDataName =
    guestExpenses === 0
      ? 'Budgets, categories and upcoming payments'
      : `${guestExpenses} ${guestExpenses === 1 ? 'expense' : 'expenses'}`;

  const email = session?.user.email ?? '';
  const name: string | undefined = session?.user.user_metadata.display_name;

  async function handleSignOut() {
    // Signing out clears the phone's copy, so changes not yet uploaded would be lost.
    const { count } = await powersync.getUploadQueueStats();
    if (count > 0) {
      showDialog(
        'Some changes are not saved to your account yet',
        `${count} ${count === 1 ? 'change' : 'changes'} made on this phone ${count === 1 ? 'has' : 'have'} not reached your account, usually because you are offline. If you sign out now, ${count === 1 ? 'it' : 'they'} will be lost.`,
        [
          { text: 'Stay signed in', style: 'cancel' },
          { text: 'Sign out anyway', style: 'destructive', onPress: signOut },
        ],
        { picture: 'alert' },
      );
      return;
    }
    if (guestDataLeft) {
      showDialog(
        `${guestDataName} on this phone ${guestExpenses === 1 ? 'is' : 'are'} not in your account`,
        `${guestExpenses === 1 ? 'It stays' : 'They stay'} on this phone after you sign out. To keep ${guestExpenses === 1 ? 'it' : 'them'} safe in your account, add ${guestExpenses === 1 ? 'it' : 'them'} first.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign out', onPress: signOut },
        ],
      );
      return;
    }
    // Always asks, as the button is easy to touch while scrolling.
    showDialog('Sign out?', 'Your expenses stay safe in your account.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', onPress: signOut },
    ]);
  }

  async function signOut() {
    setIsSigningOut(true);
    // The default scope would also sign the user out on their other devices.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    setIsSigningOut(false);
    if (error) showDialog('Could not sign out', error.message);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader title="Profile" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {session ? (
          <View style={[styles.card, styles.person]}>
            <BirdAvatar size={68} />
            <View style={styles.info}>
              {name && (
                <ThemedText style={styles.name} numberOfLines={1}>
                  {name}
                </ThemedText>
              )}
              <ThemedText style={styles.onHero} numberOfLines={1}>
                {email}
              </ThemedText>
            </View>
          </View>
        ) : (
          <>
            <View style={[styles.card, styles.guest]}>
              <BirdScene scene="house" width={170} />
              <ThemedText style={styles.name}>Using without an account</ThemedText>
              <ThemedText style={[styles.onHero, styles.centred]}>
                Your expenses are saved only on this phone and work offline. Nothing is sent
                anywhere.
              </ThemedText>
            </View>

            <ThemedText style={styles.note}>
              Sign in or create an account to keep your expenses safe if you lose or change your
              phone, and to share expenses in groups. What you have recorded here moves into your
              account.
            </ThemedText>
            <RaisedButton label="Create an account" onPress={() => router.push('/signup')} />
            <TouchableOpacity
              style={styles.textButton}
              onPress={() => router.push('/login')}
              accessibilityRole="button"
            >
              <ThemedText style={[styles.textButtonLabel, { color: theme.accent }]}>
                I already have an account
              </ThemedText>
            </TouchableOpacity>
          </>
        )}

        {session && <SyncStatus />}

        {session && guestDataLeft && (
          <View style={styles.guestData}>
            <ThemedText style={styles.guestDataTitle}>
              {guestDataName} not in your account
            </ThemedText>
            <ThemedText style={styles.note}>
              Recorded on this phone before you signed in. Adding{' '}
              {guestExpenses === 1 ? 'it' : 'them'} replaces nothing in your account.
            </ThemedText>
            <TouchableOpacity
              style={styles.guestDataButton}
              onPress={addGuestData}
              accessibilityRole="button"
            >
              <ThemedText style={styles.guestDataButtonLabel}>Add to my account</ThemedText>
            </TouchableOpacity>
          </View>
        )}

        <LinkRow icon="bell" label="Notifications" onPress={() => router.push('/notifications')} />
        {canReadMessages && (
          <LinkRow
            icon="message"
            label="Bank messages"
            onPress={() => router.push('/bank-messages')}
          />
        )}

        <AppearancePicker />

        {session && (
          <TouchableOpacity
            style={[styles.textButton, styles.signOut]}
            onPress={handleSignOut}
            disabled={isSigningOut}
            accessibilityRole="button"
            accessibilityLabel="Sign out"
          >
            {isSigningOut ? (
              <ActivityIndicator color={theme.error} />
            ) : (
              <ThemedText style={[styles.textButtonLabel, { color: theme.error }]}>
                Sign out
              </ThemedText>
            )}
          </TouchableOpacity>
        )}
        <View style={[styles.smallLinks, session && styles.belowSignOut]}>
          <TouchableOpacity
            style={styles.smallLink}
            onPress={openPrivacyPolicy}
            accessibilityRole="link"
          >
            <ThemedText style={styles.smallLinkLabel}>Privacy policy</ThemedText>
          </TouchableOpacity>
          {session && (
            <TouchableOpacity
              style={styles.smallLink}
              onPress={() => router.push('/delete-account')}
              disabled={isSigningOut}
              accessibilityRole="button"
            >
              <ThemedText style={styles.smallLinkLabel}>Delete account</ThemedText>
            </TouchableOpacity>
          )}
        </View>
        <ThemedText style={styles.version}>{describeAppVersion()}</ThemedText>
      </ScrollView>
    </SafeAreaView>
  );
}

function AppearancePicker() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const { appearance, setAppearance } = useAppearance();

  return (
    <View>
      <SectionHeader title="Appearance" />
      <View style={styles.choices} accessibilityRole="radiogroup">
        {APPEARANCES.map(({ value, label }) => {
          const isSelected = value === appearance;
          return (
            <Pressable
              key={value}
              style={[styles.choice, isSelected && styles.chosen]}
              onPress={() => setAppearance(value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
            >
              <ThemedText style={[styles.choiceLabel, isSelected && styles.chosenLabel]}>
                {label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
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
      paddingTop: 8,
      paddingBottom: 40,
      gap: 16,
    },
    card: {
      padding: 20,
      borderRadius: 26,
      backgroundColor: theme.hero,
    },
    person: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
    },
    guest: {
      alignItems: 'center',
      gap: 4,
    },
    info: {
      flex: 1,
    },
    name: {
      fontFamily: Fonts.heading,
      fontSize: 22,
      lineHeight: 32,
      fontWeight: '600',
      color: theme.onHero,
    },
    onHero: {
      fontSize: 15,
      lineHeight: 21,
      color: theme.onHero,
    },
    centred: {
      textAlign: 'center',
    },
    guestData: {
      gap: 8,
      padding: 20,
      borderRadius: 26,
      backgroundColor: theme.backgroundCard,
    },
    guestDataTitle: {
      fontSize: 17,
      lineHeight: 23,
      fontWeight: '700',
    },
    guestDataButton: {
      alignSelf: 'flex-start',
      minHeight: 44,
      justifyContent: 'center',
      paddingHorizontal: 18,
      marginTop: 4,
      borderRadius: 22,
      backgroundColor: theme.secondaryContainer,
    },
    guestDataButtonLabel: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.onSecondaryContainer,
    },
    note: {
      fontSize: 15,
      lineHeight: 22,
      color: theme.textSecondary,
    },
    textButton: {
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
    },
    textButtonLabel: {
      fontSize: 16,
      fontWeight: '700',
    },
    signOut: {
      marginTop: 16,
    },
    smallLinks: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      columnGap: 12,
    },
    belowSignOut: {
      marginTop: -8,
    },
    smallLink: {
      minHeight: 48,
      justifyContent: 'center',
      paddingHorizontal: 12,
    },
    smallLinkLabel: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    version: {
      marginTop: -8,
      fontSize: 14,
      lineHeight: 20,
      textAlign: 'center',
      color: theme.textSecondary,
    },
    choices: {
      flexDirection: 'row',
      padding: 4,
      borderRadius: 18,
      backgroundColor: theme.surfaceContainer,
    },
    choice: {
      flex: 1,
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 14,
    },
    chosen: {
      backgroundColor: theme.primary,
    },
    choiceLabel: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    chosenLabel: {
      fontWeight: '700',
      color: theme.onPrimary,
    },
  });
