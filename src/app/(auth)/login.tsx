import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { Alert, StyleSheet } from 'react-native';
import { z } from 'zod';

import { AuthForm } from '@/components/auth-form';
import { ThemedText } from '@/components/themed-text';
import { FormInput } from '@/components/ui/FormInput';
import { APP_NAME, TAGLINE } from '@/constants/brand';
import { useTheme } from '@/hooks/use-theme';
import { sendConfirmationCode } from '@/utils/auth';
import { supabase } from '@/utils/supabase';

const loginSchema = z.object({
  email: z.email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export default function Login() {
  const theme = useTheme();
  const router = useRouter();
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  // On success, AuthProvider picks up the new session and the route guards redirect.
  const onSubmit = handleSubmit(async (credentials) => {
    const { error } = await supabase.auth.signInWithPassword(credentials);
    if (error?.code === 'email_not_confirmed') {
      // Send a fresh code; the email may have been lost or the old code expired.
      await sendConfirmationCode(credentials.email);
      router.push({ pathname: '/confirm-email', params: { email: credentials.email } });
    } else if (error) {
      Alert.alert('Could not sign in', error.message);
    }
  });

  return (
    <AuthForm
      icon="cottage"
      title={APP_NAME}
      subtitle={TAGLINE}
      submitLabel="Sign In"
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      switchPrompt="Don't have an account?"
      switchLabel="Sign Up"
      switchHref="/signup"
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
      <FormInput
        control={control}
        name="password"
        label="Password"
        icon="lock-outline"
        placeholder="Enter your password"
        autoComplete="current-password"
        secureTextEntry
      />
      <Link href="/forgot-password" style={styles.forgotLink}>
        <ThemedText style={[styles.forgotText, { color: theme.primary }]}>
          Forgot password?
        </ThemedText>
      </Link>
    </AuthForm>
  );
}

const styles = StyleSheet.create({
  forgotLink: {
    alignSelf: 'flex-end',
  },
  forgotText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
