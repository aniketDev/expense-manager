import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Alert } from 'react-native';
import { z } from 'zod';

import { AuthForm } from '@/components/auth-form';
import { FormInput } from '@/components/ui/FormInput';
import { supabase } from '@/utils/supabase';

const loginSchema = z.object({
  email: z.email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export default function Login() {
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
    if (error) Alert.alert('Could not sign in', error.message);
  });

  return (
    <AuthForm
      icon="account-balance-wallet"
      title="Welcome"
      subtitle="Sign in to manage your budget"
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
    </AuthForm>
  );
}
