import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { z } from 'zod';

import { AuthForm } from '@/components/auth-form';
import { ThemedText } from '@/components/themed-text';
import { FormInput } from '@/components/ui/FormInput';
import { useTheme } from '@/hooks/use-theme';
import { showDialog } from '@/utils/dialog';
import { openPrivacyPolicy } from '@/utils/privacy-policy';
import { supabase } from '@/utils/supabase';

const signupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export default function Signup() {
  const theme = useTheme();
  const router = useRouter();
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: name } },
    });

    if (error) {
      showDialog('Could not sign up', error.message);
      return;
    }

    // With email confirmation on, there is no session until the emailed code is entered.
    if (!data.session || !data.user) {
      router.push({ pathname: '/confirm-email', params: { email } });
      return;
    }

    // A DB trigger normally creates the profile, so a failure here should not block signup.
    const { error: profileError } = await supabase
      .from('profiles')
      .upsert({ id: data.user.id, email, display_name: name }, { onConflict: 'id' });
    if (profileError) console.warn('Profile upsert failed:', profileError.message);
  });

  return (
    <AuthForm
      scene="flock"
      title="Create account"
      subtitle="Keep your expenses safe and share them in groups"
      submitLabel="Create account"
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      switchPrompt="Already have an account?"
      switchLabel="Sign in"
      switchHref="/login"
    >
      <FormInput
        control={control}
        name="name"
        label="Full name"
        icon="person"
        placeholder="Enter your name"
        autoCapitalize="words"
        autoComplete="name"
      />
      <FormInput
        control={control}
        name="email"
        label="Email"
        icon="mail"
        placeholder="Enter your email"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <FormInput
        control={control}
        name="password"
        label="Password"
        icon="lock"
        placeholder="Create a password"
        autoComplete="new-password"
        secureTextEntry
      />
      <TouchableOpacity onPress={openPrivacyPolicy} accessibilityRole="link">
        <ThemedText style={[styles.policy, { color: theme.textSecondary }]}>
          Our{' '}
          <ThemedText style={[styles.policy, styles.policyLink, { color: theme.accent }]}>
            privacy policy
          </ThemedText>{' '}
          says what we store and who can see it.
        </ThemedText>
      </TouchableOpacity>
    </AuthForm>
  );
}

const styles = StyleSheet.create({
  policy: {
    fontSize: 15,
    lineHeight: 21,
  },
  policyLink: {
    fontWeight: '700',
  },
});
