import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert, StyleSheet, TouchableOpacity } from 'react-native';
import { z } from 'zod';

import { AuthForm } from '@/components/auth-form';
import { ThemedText } from '@/components/themed-text';
import { FormInput } from '@/components/ui/FormInput';
import { useTheme } from '@/hooks/use-theme';
import { createRecoveryClient, supabase } from '@/utils/supabase';

const requestSchema = z.object({
  email: z.email('Please enter a valid email address'),
});

const resetSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6,10}$/, 'Enter the code from the email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

async function sendCode(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) Alert.alert('Could not send the code', error.message);
  return !error;
}

export default function ForgotPassword() {
  const [email, setEmail] = useState<string | null>(null);

  return email ? <ResetStep email={email} /> : <RequestStep onSent={setEmail} />;
}

function RequestStep({ onSent }: { onSent: (email: string) => void }) {
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(requestSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    if (await sendCode(email)) onSent(email);
  });

  return (
    <AuthForm
      icon="lock-reset"
      title="Forgot Password"
      subtitle="We'll email you a code to reset it"
      submitLabel="Send Code"
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      switchPrompt="Remembered it?"
      switchLabel="Sign In"
      switchHref="/login"
    >
      <FormInput
        control={control}
        name="email"
        label="Email"
        icon="mail-outline"
        placeholder="Enter your email"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
    </AuthForm>
  );
}

function ResetStep({ email }: { email: string }) {
  const theme = useTheme();
  const router = useRouter();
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
          Alert.alert('Could not check the code', error.message);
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
        Alert.alert('Could not change your password', error.message);
      }
      return;
    }

    // Hand the session to the main client; the route guards then open the app.
    const { data } = await recovery.auth.getSession();
    const signIn = data.session && (await supabase.auth.setSession(data.session));
    if (!signIn || signIn.error) {
      Alert.alert('Password changed', 'Sign in with your new password.');
      router.dismissTo('/login');
    }
  });

  async function handleResend() {
    setIsResending(true);
    if (await sendCode(email)) Alert.alert('Code sent', 'Use the code in the newest email.');
    setIsResending(false);
  }

  return (
    <AuthForm
      icon="lock-reset"
      title="Reset Password"
      subtitle={`If ${email} has an account, we've emailed it a code.`}
      submitLabel="Change Password"
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      switchPrompt="Remembered it?"
      switchLabel="Sign In"
      switchHref="/login"
    >
      <FormInput
        control={control}
        name="code"
        label="Code"
        icon="pin"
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
          <ThemedText style={[styles.resendText, { color: theme.primary }]}>
            {isResending ? 'Sending…' : 'Send a new code'}
          </ThemedText>
        </TouchableOpacity>
      )}
      <FormInput
        control={control}
        name="password"
        label="New Password"
        icon="lock-outline"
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
