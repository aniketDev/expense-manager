import { zodResolver } from '@hookform/resolvers/zod';
import type { Href } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { z } from 'zod';

import { AuthForm } from '@/components/auth-form';
import { ThemedText } from '@/components/themed-text';
import { FormInput } from '@/components/ui/FormInput';
import { useTheme } from '@/hooks/use-theme';
import { sendPasswordCode } from '@/utils/auth';
import { showDialog } from '@/utils/dialog';
import { createRecoveryClient, supabase } from '@/utils/supabase';

const resetSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6,10}$/, 'Enter the code from the email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type Props = {
  /** Where the code was sent. */
  email: string;
  subtitle: string;
  backPrompt: string;
  backLabel: string;
  backHref: Href;
  /** Called once the password has changed and the person is signed in with it. */
  onChanged?: () => void;
  /** Called if the password changed but signing in with it failed. */
  onSignInNeeded: () => void;
};

/** Chooses a new password with a code from an email that has just been sent. */
export function ResetPasswordForm({
  email,
  subtitle,
  backPrompt,
  backLabel,
  backHref,
  onChanged,
  onSignInNeeded,
}: Props) {
  const theme = useTheme();
  const [recovery] = useState(createRecoveryClient);
  // A code works only once, so a retry after a rejected password must not check it again.
  const [isCodeAccepted, setIsCodeAccepted] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(resetSchema),
    defaultValues: { code: '', password: '' },
  });

  const onSubmit = handleSubmit(async ({ code, password }) => {
    if (!isCodeAccepted) {
      const { error } = await recovery.auth.verifyOtp({ email, token: code, type: 'recovery' });
      if (error) {
        if (error.code === 'otp_expired') {
          setError('code', { message: 'This code is wrong or has expired' });
        } else {
          showDialog('Could not check the code', error.message);
        }
        return;
      }
      setIsCodeAccepted(true);
    }

    const { error } = await recovery.auth.updateUser({ password });
    if (error) {
      if (error.code === 'same_password' || error.code === 'weak_password') {
        setError('password', { message: error.message });
      } else {
        showDialog('Could not change your password', error.message);
      }
      return;
    }

    // Hand the session to the main client; the route guards then open the app.
    const { data } = await recovery.auth.getSession();
    const signIn = data.session && (await supabase.auth.setSession(data.session));
    if (!signIn || signIn.error) {
      showDialog('Password changed', 'Sign in with your new password.', undefined, {
        picture: 'bird',
      });
      onSignInNeeded();
      return;
    }
    onChanged?.();
  });

  async function handleResend() {
    setIsResending(true);
    if (await sendPasswordCode(email))
      showDialog('Code sent', 'Use the code in the newest email.', undefined, { picture: 'bird' });
    setIsResending(false);
  }

  return (
    <AuthForm
      scene="house"
      title="Reset password"
      subtitle={subtitle}
      submitLabel="Change password"
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      switchPrompt={backPrompt}
      switchLabel={backLabel}
      switchHref={backHref}
    >
      <FormInput
        control={control}
        name="code"
        label="Code"
        icon="code"
        placeholder="Enter the code"
        autoComplete="one-time-code"
        keyboardType="number-pad"
        maxLength={10}
        editable={!isCodeAccepted}
      />
      {!isCodeAccepted && (
        <TouchableOpacity
          style={styles.resend}
          onPress={handleResend}
          disabled={isResending || isSubmitting}
          accessibilityRole="button"
          hitSlop={8}
        >
          <ThemedText style={[styles.resendText, { color: theme.accent }]}>
            {isResending ? 'Sending…' : 'Send a new code'}
          </ThemedText>
        </TouchableOpacity>
      )}
      <FormInput
        control={control}
        name="password"
        label="New password"
        icon="lock"
        placeholder="Create a new password"
        autoComplete="new-password"
        secureTextEntry
      />
    </AuthForm>
  );
}

const styles = StyleSheet.create({
  resend: {
    alignSelf: 'flex-end',
  },
  resendText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
