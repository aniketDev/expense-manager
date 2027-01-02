import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { StyleSheet } from 'react-native';

import { PERSONAL, type AddTo, type ExpenseDraft } from '@/components/add-to-row';
import { AmountFormScreen } from '@/components/amount-form-screen';
import { ExpenseForm } from '@/components/expense-form';
import { GroupExpenseForm } from '@/components/group-expense-form';
import { MerchantNoteFields } from '@/components/merchant-note-fields';
import { ModalLoadState } from '@/components/modal-load-state';
import { ThemedText } from '@/components/themed-text';
import type { PersonalStore } from '@/data/personal/types';
import { useAuthContext } from '@/hooks/use-auth-context';
import type { AddedExpense } from '@/hooks/use-bank-messages';
import { useConfirmDiscard } from '@/hooks/use-confirm-discard';
import { useGroups } from '@/hooks/use-groups';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { useTheme } from '@/hooks/use-theme';
import { warnIfOverBudget } from '@/utils/budget-warning';

type Props = {
  title?: string;
  /**
   * What is chosen at first: `PERSONAL`, a group's id, or `groups` for the user's only group,
   * leaving the choice to them when they have several.
   */
  start: string;
  /** What to fill in at first. Only read on the first render. */
  initialDraft?: ExpenseDraft;
  /** Saves a personal expense, if that takes more than adding it. */
  savePersonal?: PersonalStore['addExpense'];
  onAdded?: (expense: AddedExpense) => void | Promise<void>;
};

/** The form for a new expense, personal or in one of the user's groups. */
export function AddExpense({
  title = 'New expense',
  start,
  initialDraft,
  savePersonal,
  onAdded,
}: Props) {
  const store = usePersonalStore();
  const { session } = useAuthContext();
  const { groups, error, reload } = useGroups();
  const [chosen, setChosen] = useState<string | null>(null);
  const [draft, setDraft] = useState(initialDraft);
  // Decided once, so that groups loading again can't move an expense being typed.
  const [first, setFirst] = useState(start === 'groups' ? null : start);

  if (first === null) {
    if (groups) {
      setFirst(groups.length === 0 ? PERSONAL : groups.length === 1 ? groups[0].id : 'ask');
    } else if (!session || error) {
      // Personal expenses can be added without the groups, such as offline.
      setFirst(PERSONAL);
    }
    return <ModalLoadState title={title} error={null} onRetry={reload} />;
  }

  const place = chosen ?? first;
  const addTo: AddTo | undefined = groups?.length
    ? {
        places: [{ id: PERSONAL, name: 'Personal' }, ...groups],
        value: place === 'ask' ? null : place,
        onChange: (id, draft) => {
          setDraft(draft);
          setChosen(id);
        },
      }
    : undefined;

  if (place === PERSONAL) {
    return (
      <ExpenseForm
        title={title}
        addTo={addTo}
        draft={draft}
        onSave={async (fields) => {
          const result = await (savePersonal ?? store.addExpense)(fields);
          // Not awaited: the form closes while the check runs.
          if (!result.error) {
            onAdded?.({ id: result.data, amount: fields.amount, groupId: null });
            warnIfOverBudget(store, fields);
          }
          return result;
        }}
      />
    );
  }

  if (place === 'ask' && addTo) return <ChoosePlaceForm title={title} addTo={addTo} />;

  const group = groups?.find(({ id }) => id === place);
  if (!group || !session) {
    return (
      <ModalLoadState
        title={title}
        error={error ?? (groups && 'This group was deleted, or you are no longer in it.')}
        onRetry={reload}
      />
    );
  }
  return (
    <GroupExpenseForm
      // Each group has its own members and categories.
      key={group.id}
      title={title}
      group={group}
      userId={session.user.id}
      addTo={addTo}
      draft={draft}
      onAdded={onAdded}
    />
  );
}

/** Shown until a place is chosen: the parts of the form that every place has. */
function ChoosePlaceForm({ title, addTo }: { title: string; addTo: AddTo }) {
  const theme = useTheme();
  const { control, getValues, setValue } = useForm({
    defaultValues: { amount: '', title: '', merchant: '', date: new Date() },
  });
  const [amount, note, merchant, date] = useWatch({
    control,
    name: ['amount', 'title', 'merchant', 'date'],
  });
  useConfirmDiscard(!!(amount || note.trim() || merchant.trim()), 'Discard this expense?');

  return (
    <AmountFormScreen
      title={title}
      initialAmount=""
      onAmountChange={(amount) => setValue('amount', amount)}
      date={date}
      onDateChange={(date) => setValue('date', date)}
      addTo={{ ...addTo, onChange: (id) => addTo.onChange(id, getValues()) }}
      isSubmitting={false}
      // Nothing can be saved until a place is chosen, which the button asks for.
      onSubmit={() => {}}
    >
      <MerchantNoteFields control={control} notePlaceholder="e.g. Dinner at the beach">
        <ThemedText style={[styles.hint, { color: theme.textSecondary }]}>
          Choose Personal or a group to see its categories.
        </ThemedText>
      </MerchantNoteFields>
    </AmountFormScreen>
  );
}

const styles = StyleSheet.create({
  hint: {
    paddingVertical: 40,
    paddingHorizontal: 24,
    fontSize: 15,
    textAlign: 'center',
  },
});
