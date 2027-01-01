import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { CategoryForm } from '@/components/category-form';
import { CategoryPicker } from '@/components/category-picker';
import { FormScreen } from '@/components/form-screen';
import { ModalLoadState } from '@/components/modal-load-state';
import { ThemedText } from '@/components/themed-text';
import { useGroupCategories, type GroupCategory } from '@/hooks/use-group-categories';
import { useGroup } from '@/hooks/use-groups';
import { showDialog } from '@/utils/dialog';
import { budgetLabel } from '@/utils/group';
import { supabase } from '@/utils/supabase';

const FOREIGN_KEY_VIOLATION = '23503';

const formatCount = (count: number) => `${count} ${count === 1 ? 'expense' : 'expenses'}`;

/** Returns whether it worked, after telling the user if it did not. */
async function deleteCategory(id: string) {
  const { error } = await supabase.from('group_categories').delete().eq('id', id);
  if (error) {
    showDialog(
      'Could not delete category',
      error.code === FOREIGN_KEY_VIOLATION
        ? 'It still has expenses, perhaps just added. Please try again.'
        : error.message,
    );
  }
  return !error;
}

export default function EditGroupCategory() {
  const { id, categoryId } = useLocalSearchParams<{ id: string; categoryId: string }>();
  const router = useRouter();
  const { group } = useGroup(id);
  const { categories, error, reload } = useGroupCategories(id);
  // Set once the user asks to delete a category that still has expenses.
  const [expensesToMove, setExpensesToMove] = useState<number | null>(null);

  const category = categories?.find((category) => category.id === categoryId);
  if (!categories || !category) {
    return (
      <ModalLoadState
        title="Edit category"
        error={error ?? (categories ? 'This category no longer exists.' : null)}
        onRetry={reload}
      />
    );
  }

  async function handleDelete() {
    const { count, error } = await supabase
      .from('group_expenses')
      .select('id', { count: 'exact', head: true })
      .eq('category_id', categoryId);

    if (error || count === null) {
      showDialog('Could not delete category', error?.message || 'Please try again.');
      return;
    }
    if (count > 0) {
      setExpensesToMove(count);
      return;
    }
    showDialog(`Delete ${category!.name}?`, 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (await deleteCategory(categoryId)) router.back();
        },
      },
    ]);
  }

  if (expensesToMove !== null) {
    return <MoveExpenses category={category} categories={categories} count={expensesToMove} />;
  }

  return (
    <CategoryForm
      title="Edit category"
      submitLabel="Save changes"
      category={category}
      otherCategories={categories}
      budgetLabel={`${budgetLabel(group?.budget_period ?? 'monthly')} (optional)`}
      // `single()` reports an error if the category was deleted in the meantime.
      onSave={(fields, budget) =>
        supabase
          .from('group_categories')
          .update({ ...fields, budget_amount: budget })
          .eq('id', categoryId)
          .select('id')
          .single()
      }
      onDelete={handleDelete}
    />
  );
}

type MoveProps = { category: GroupCategory; categories: GroupCategory[]; count: number };

/** Picks a new category for the expenses, then moves them and deletes the old one. */
function MoveExpenses({ category, categories, count }: MoveProps) {
  const router = useRouter();
  const [targetId, setTargetId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const targets = categories.filter(({ id }) => id !== category.id);

  async function handleSubmit() {
    if (!targetId) {
      showDialog('Choose a category', `Pick where to move ${formatCount(count)}.`);
      return;
    }

    setIsSubmitting(true);
    const { data, error } = await supabase
      .from('group_expenses')
      .update({ category_id: targetId })
      .eq('category_id', category.id)
      .select('id');
    if (error) {
      showDialog('Could not move expenses', error.message);
    } else if (data.length < count) {
      // Row-level security skips expenses the user can't edit.
      showDialog(
        'Could not move every expense',
        'Some were added by other members. They, or the group’s creator, can move them.',
      );
    }

    const isDeleted = !error && data.length >= count && (await deleteCategory(category.id));
    setIsSubmitting(false);
    if (isDeleted) router.back();
  }

  return (
    <FormScreen
      title="Delete category"
      submitLabel="Move and delete"
      isSubmitting={isSubmitting}
      onSubmit={handleSubmit}
    >
      <ThemedText>
        {targets.length > 0
          ? `"${category.name}" has ${formatCount(count)}. Choose where to move them. The category is then deleted, which cannot be undone.`
          : `"${category.name}" has ${formatCount(count)} and is the group's only category. Add another one to move them to first.`}
      </ThemedText>
      <CategoryPicker categories={targets} value={targetId} onChange={setTargetId} />
    </FormScreen>
  );
}
