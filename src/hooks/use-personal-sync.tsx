import { createContext, useContext } from 'react';

export type PersonalSyncContextType = {
  /** True while a guest's data is being added to the account they signed in to. */
  isMovingGuestData: boolean;
  /** What a guest recorded on this phone that is not in the signed-in account, if anything. */
  guestDataLeft: { expenses: number } | null;
  /** Adds `guestDataLeft` to the account. */
  addGuestData: () => void;
};

export const PersonalSyncContext = createContext<PersonalSyncContextType>({
  isMovingGuestData: false,
  guestDataLeft: null,
  addGuestData: () => {},
});

export const usePersonalSync = () => useContext(PersonalSyncContext);
