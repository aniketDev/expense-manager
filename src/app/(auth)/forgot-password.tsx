import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { AuthForm } from '@/components/auth-form';
import { ResetPasswordForm } from '@/components/reset-password-form';
import { FormInput } from '@/components/ui/FormInput';
import { sendPasswordCode } from '@/utils/auth';

const requestSchema = z.object({
  email: z.email('Please enter a valid email address'),
});

export default function ForgotPassword() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);

  return email ? (
    <ResetPasswordForm
      email={email}
      subtitle={`If ${email} has an account, we've emailed it a code.`}
      backPrompt="Remembered it?"
      backLabel="Sign in"
      backHref="/login"
      onSignInNeeded={() => router.dismissTo('/login')}
    />
  ) : (
    <RequestStep onSent={setEmail} />
  );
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
    if (await sendPasswordCode(email)) onSent(email);
  });

  return (
    <AuthForm
      scene="house"
      title="Forgot password?"
      subtitle="We'll email you a code to reset it"
      submitLabel="Send code"
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      switchPrompt="Remembered it?"
      switchLabel="Sign in"
      switchHref="/login"
    >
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
    </AuthForm>
  );
}
