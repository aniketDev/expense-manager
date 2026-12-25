import { Session } from '@supabase/supabase-js';
import { createContext, useContext } from 'react';

export type AuthContextType = {
  session: Session | null;
  isInitialized: boolean;
  /** True while a guest's expenses are being added to the account they signed in to. */
  isMovingGuestData: boolean;
};

export const AuthContext = createContext<AuthContextType>({
  session: null,
  isInitialized: false,
  isMovingGuestData: false,
});

export const useAuthContext = () => useContext(AuthContext);
