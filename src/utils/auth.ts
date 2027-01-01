import { showDialog } from '@/utils/dialog';
import { supabase } from '@/utils/supabase';

/** Emails a new confirmation code. Returns whether it was sent, after telling the user if not. */
export async function sendConfirmationCode(email: string) {
  const { error } = await supabase.auth.resend({ type: 'signup', email });
  if (error) showDialog('Could not send a code', error.message);
  return !error;
}

/** Emails a code for choosing a new password. Returns whether it was sent, as above. */
export async function sendPasswordCode(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) showDialog('Could not send the code', error.message);
  return !error;
}
