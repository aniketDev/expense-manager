import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { z } from 'zod';

import { AuthForm } from '@/components/auth-form';
import { ThemedText } from '@/components/themed-text';
import { FormInput } from '@/components/ui/FormInput';
import { useTheme } from '@/hooks/use-theme';
import { sendConfirmationCode } from '@/utils/auth';
import { showDialog } from '@/utils/dialog';
import { supabase } from '@/utils/supabase';

const schema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6,10}$/, 'Enter the code from the email'),
});

/** Confirms a new account with the code emailed to it, which also signs the user in. */
export default function ConfirmEmail() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const theme = useTheme();
  const [isResending, setIsResending] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { code: '' },
  });

  // On success, AuthProvider picks up the new session and the route guards open the app.
  const onSubmit = handleSubmit(async ({ code }) => {
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'signup' });
    if (!error) return;
    if (error.code === 'otp_expired') {
      setError('code', { message: 'This code is wrong or has expired' });
    } else {
      showDialog('Could not confirm your email', error.message);
    }
  });

  async function handleResend() {
    setIsResending(true);
    if (await sendConfirmationCode(email)) {
      showDialog('Code sent', 'Use the code in the newest email.', undefined, { picture: 'bird' });
    }
    setIsResending(false);
  }

  return (
    <AuthForm
      scene="letter"
      title="Confirm your email"
      subtitle={`We've emailed a code to ${email}. Check your spam folder if it isn't there.`}
      submitLabel="Confirm"
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      switchPrompt="Wrong email?"
      switchLabel="Start again"
      switchHref="/signup"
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
      />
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
