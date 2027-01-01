import { useRouter } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useState } from 'react';

import { showDialog } from '@/utils/dialog';

/**
 * Asks before a form with changes closes, however it is closed. Returns a function that closes it
 * without asking, for after saving or deleting.
 */
export function useConfirmDiscard(hasChanges: boolean, question: string) {
  const router = useRouter();
  const [isClosing, setIsClosing] = useState(false);

  const stopAsking = usePreventRemove(hasChanges && !isClosing, ({ repeat }) => {
    showDialog(question, 'What you entered will be lost.', [
      { text: 'Keep editing', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          setIsClosing(true);
          repeat();
        },
      },
    ]);
  });

  return () => {
    setIsClosing(true);
    stopAsking();
    router.back();
  };
}
