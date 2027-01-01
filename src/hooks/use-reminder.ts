import { useEffect, useState } from 'react';

import { showDialog } from '@/utils/dialog';
import { getReminder, saveReminder, type Reminder } from '@/utils/reminder';

/** The daily reminder to add expenses, kept on this phone. `null` while reading it. */
export function useReminder() {
  const [reminder, setReminder] = useState<Reminder | null>(null);

  useEffect(() => {
    getReminder().then(setReminder);
  }, []);

  function change(next: Reminder) {
    setReminder(next);
    saveReminder(next).catch(() => {
      setReminder(reminder);
      showDialog('Could not save the reminder', 'Please try again.');
    });
  }

  return { reminder, changeReminder: change };
}
