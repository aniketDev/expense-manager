import { useLocalSearchParams } from 'expo-router';

import { CategoryForm } from '@/components/category-form';
import { useGroupCategories } from '@/hooks/use-group-categories';
import { useGroup } from '@/hooks/use-groups';
import { budgetLabel } from '@/utils/group';
import { supabase } from '@/utils/supabase';

export default function AddGroupCategory() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { group } = useGroup(id);
  const { categories } = useGroupCategories(id);

  return (
    <CategoryForm
      title="Add Category"
      submitLabel="Save Category"
      otherCategories={categories}
      budgetLabel={`${budgetLabel(group?.budget_period ?? 'monthly')} (optional)`}
      onSave={(fields, budget) =>
        supabase.from('group_categories').insert({
          ...fields,
          group_id: id,
          budget_amount: budget,
          // At the end of the list.
          sort_order: categories?.length ?? 999,
        })
      }
    />
  );
}
