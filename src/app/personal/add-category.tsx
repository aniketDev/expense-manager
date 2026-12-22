import { CategoryForm } from '@/components/category-form';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useCategories } from '@/hooks/use-categories';
import { supabase } from '@/utils/supabase';

export default function AddCategory() {
  const { session } = useAuthContext();
  const { categories } = useCategories();

  return (
    <CategoryForm
      title="Add Category"
      submitLabel="Save Category"
      otherCategories={categories}
      onSave={(fields) =>
        supabase.from('categories').insert({
          ...fields,
          user_id: session!.user.id,
          // At the end of the list. Orders are numbered from 0 once the user reorders.
          sort_order: categories?.length ?? 999,
        })
      }
    />
  );
}
