import { createContext, useContext } from 'react';

/** True inside an amount form on a phone too short for its usual spacing. */
export const CompactFormContext = createContext(false);

export const useCompactForm = () => useContext(CompactFormContext);
