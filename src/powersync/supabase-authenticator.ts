import type { Authenticator } from '@powersync/react-native';

import { supabase } from '@/utils/supabase';

/**
 * Gives PowerSync the signed-in user's Supabase access token, which PowerSync checks to decide
 * which rows to sync (its Client Auth is set to "Use Supabase Auth").
 *
 * Unlike the dashboard's template, this uses the app's own Supabase client: signing in and out
 * stays with the existing screens and `AuthProvider`.
 */
export class SupabaseAuthenticator implements Authenticator {
  private cachedToken: string | null = null;

  /**
   * Returns the access token, cached until the SDK calls `invalidateCredentials()`. After that,
   * `getSession()` returns a fresh token, because supabase-js refreshes a session that is about to
   * expire.
   */
  async resolveCredentials(): Promise<string> {
    if (this.cachedToken) return this.cachedToken;

    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();
    if (!session || error) {
      throw new Error(`Could not get Supabase credentials: ${error?.message ?? 'not signed in'}`);
    }
    this.cachedToken = session.access_token;
    return this.cachedToken;
  }

  /** Called by the SDK before the token expires and when the PowerSync Service rejects it. */
  invalidateCredentials(): void {
    this.cachedToken = null;
  }
}
