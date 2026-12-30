import { useRouter } from 'expo-router';

import { ResetPasswordForm } from '@/components/reset-password-form';
import { useAuthContext } from '@/hooks/use-auth-context';

/** For someone signed in who forgot their password. The code is sent before this opens. */
export default function ResetPassword() {
  const router = useRouter();
  const { session } = useAuthContext();
  const email = session?.user.email;
  if (!email) return null;

  return (
    <ResetPasswordForm
      email={email}
      subtitle={`We've emailed a code to ${email}.`}
      backPrompt="Remembered it?"
      backLabel="Go back"
      backHref="/delete-account"
      onChanged={() => router.back()}
      onSignInNeeded={() => router.back()}
    />
  );
}
