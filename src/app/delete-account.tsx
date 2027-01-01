import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { KeyboardAvoidingView, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';

import { Icon, type IconName } from '@/components/icon';
import { ModalLoadState } from '@/components/modal-load-state';
import { ThemedText } from '@/components/themed-text';
import { FormInput } from '@/components/ui/FormInput';
import { RaisedButton } from '@/components/ui/RaisedButton';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import type { Theme } from '@/constants/theme';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { usePersonalSync } from '@/hooks/use-personal-sync';
import { useTheme } from '@/hooks/use-theme';
import type { Database } from '@/types/database.types';
import { sendPasswordCode } from '@/utils/auth';
import { showDialog } from '@/utils/dialog';
import { createRecoveryClient, supabase } from '@/utils/supabase';

const TITLE = 'Delete account';

const schema = z.object({ password: z.string().min(1, 'Enter your password') });

/** One of the person's groups. `outcome` is `deleted`, `passed` to `new_owner`, or `kept`. */
type AffectedGroup = Database['public']['Functions']['account_deletion_preview']['Returns'][number];

/** "Trip", "Trip and Flat" or "Trip, Flat and Office". */
function listNames(names: string[]) {
  if (names.length < 2) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** Says what deleting the account does, then deletes it once the password is entered again. */
export default function DeleteAccount() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const { session } = useAuthContext();
  const { guestDataLeft } = usePersonalSync();
  const [groups, setGroups] = useState<AffectedGroup[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { password: '' } });
  const password = useWatch({ control, name: 'password' });
  const email = session?.user.email ?? '';

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('account_deletion_preview');
    if (data) setGroups(data);
    setLoadError(error?.message ?? null);
  }, []);
  useLoadOnFocus(load);

  const onSubmit = handleSubmit(async ({ password }) => {
    // The database only deletes an account whose password was entered in the last few minutes.
    const confirmed = createRecoveryClient();
    const { error: passwordError } = await confirmed.auth.signInWithPassword({ email, password });
    if (passwordError) {
      if (passwordError.code === 'invalid_credentials') {
        setError('password', { message: 'This password is wrong' });
      } else {
        showDialog('Could not check your password', passwordError.message);
      }
      return;
    }

    const { error } = await confirmed.rpc('delete_account');
    if (error) {
      showDialog('Could not delete your account', error.message);
      return;
    }

    // The route guards then return to Home, and the phone's copy of the account is cleared.
    const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
    showDialog(
      'Your account was deleted',
      signOutError
        ? 'Sign out from your profile to clear what is left of it on this phone.'
        : 'You can keep using SpendNest without an account.',
      undefined,
      { picture: 'bird' },
    );
  });

  async function handleForgot() {
    setIsSendingCode(true);
    if (await sendPasswordCode(email)) {
      reset();
      router.push('/reset-password');
    }
    setIsSendingCode(false);
  }

  if (!groups) {
    return <ModalLoadState title={TITLE} error={loadError} onRetry={load} backIcon="back" />;
  }

  const deleted = groups.filter(({ outcome }) => outcome === 'deleted');
  const kept = groups.filter(({ outcome }) => outcome !== 'deleted');
  const passed = groups.filter(({ outcome }) => outcome === 'passed');

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.screen} behavior="padding">
        <ScreenHeader title={TITLE} />
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <ThemedText>This deletes your account straight away. It can&apos;t be undone.</ThemedText>

          <View style={styles.card}>
            <ThemedText style={styles.cardTitle}>Deleted</ThemedText>
            <Item icon="delete" color={theme.error}>
              Your personal expenses, categories and budgets
            </Item>
            <Item icon="delete" color={theme.error}>
              Your name, email and sign-in
            </Item>
            {deleted.length > 0 && (
              <Item icon="delete" color={theme.error}>
                {listNames(deleted.map(({ group_name }) => group_name))},{' '}
                {deleted.length === 1 ? 'a group' : 'groups'} nobody else has joined
              </Item>
            )}
          </View>

          {kept.length > 0 && (
            <>
              <View style={styles.card}>
                <ThemedText style={styles.cardTitle}>Kept for the people in your groups</ThemedText>
                <Item icon="groups" color={theme.iconAccent}>
                  Your expenses and payments in {listNames(kept.map((group) => group.group_name))},
                  so that balances stay right. Your name there becomes “Former member”.
                </Item>
                {passed.map(({ group_id, group_name, new_owner }) => (
                  <Item key={group_id} icon="groups" color={theme.iconAccent}>
                    {group_name}, which you created, passes to {new_owner}.
                  </Item>
                ))}
              </View>
              <ThemedText style={styles.note}>
                If you owe someone or they owe you, settle up first. Afterwards the group can&apos;t
                tell who “Former member” was.
              </ThemedText>
            </>
          )}

          {guestDataLeft && (
            <ThemedText style={styles.note}>
              What you recorded on this phone before signing in, and never added to your account,
              stays on this phone.
            </ThemedText>
          )}

          <FormInput
            control={control}
            name="password"
            label="Enter your password to confirm"
            icon="lock"
            placeholder="Enter your password"
            autoComplete="current-password"
            secureTextEntry
          />
          <TouchableOpacity
            style={styles.forgot}
            onPress={handleForgot}
            disabled={isSendingCode || isSubmitting}
            accessibilityRole="button"
            hitSlop={12}
          >
            <ThemedText style={styles.forgotText}>
              {isSendingCode ? 'Sending a code…' : 'Forgot password?'}
            </ThemedText>
          </TouchableOpacity>

          <RaisedButton
            label="Delete my account"
            onPress={onSubmit}
            isBusy={isSubmitting}
            isMuted={!password}
            isDanger
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type ItemProps = { icon: IconName; color: string; children: ReactNode };

function Item({ icon, color, children }: ItemProps) {
  return (
    <View style={itemStyles.row}>
      <Icon name={icon} size={22} color={color} />
      <ThemedText style={itemStyles.text}>{children}</ThemedText>
    </View>
  );
}

const itemStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  text: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
  },
});

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      paddingHorizontal: 20,
      paddingBottom: 24,
      gap: 14,
    },
    card: {
      gap: 10,
      paddingHorizontal: 20,
      paddingVertical: 18,
      borderRadius: 26,
      backgroundColor: theme.backgroundCard,
    },
    cardTitle: {
      fontSize: 17,
      lineHeight: 23,
      fontWeight: '700',
    },
    note: {
      fontSize: 14,
      lineHeight: 20,
      color: theme.textSecondary,
    },
    forgot: {
      alignSelf: 'flex-end',
      marginBottom: 4,
    },
    forgotText: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.accent,
    },
  });
