import { createContext, useContext } from 'react';

export type PersonalSyncContextType = {
  /** True while a guest's data is being added to the account they signed in to. */
  isMovingGuestData: boolean;
};

export const PersonalSyncContext = createContext<PersonalSyncContextType>({
  isMovingGuestData: false,
});

export const usePersonalSync = () => useContext(PersonalSyncContext);
