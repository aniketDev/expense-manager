import { useCallback, useEffect, useState } from 'react';

import { usePersonalStore } from '@/hooks/use-personal-store';
import { useReloadOnPersonalChange } from '@/hooks/use-reload-on-personal-change';
import { useToday } from '@/hooks/use-today';
import { showDialog } from '@/utils/dialog';
import {
  getDueReminders,
  planDueReminders,
  saveDueReminders,
  type DueReminders,
} from '@/utils/due-reminders';

/** The reminders of upcoming payments, kept on this phone. `null` while reading the settings. */
export function useDueReminders() {
  const [settings, setSettings] = useState<DueReminders | null>(null);

  useEffect(() => {
    getDueReminders().then(setSettings);
  }, []);

  function change(next: DueReminders) {
    setSettings(next);
    saveDueReminders(next).catch(() => {
      setSettings(settings);
      showDialog('Could not save the reminder', 'Please try again.');
    });
  }

  return { dueReminders: settings, changeDueReminders: change };
}

/** Keeps the reminders in step with the payments on this phone. Use once, for the whole app. */
export function useDueReminderPlanner() {
  const store = usePersonalStore();
  const today = useToday();

  const plan = useCallback(async () => {
    const { data } = await store.plannedPayments();
    if (data) await planDueReminders(data);
  }, [store]);

  // Each day as well, as only the next ones are planned.
  useEffect(() => {
    plan();
  }, [plan, today]);
  useReloadOnPersonalChange(plan);
}
