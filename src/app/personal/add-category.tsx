import { CategoryForm } from '@/components/category-form';
import { useAuthContext } from '@/hooks/use-auth-context';
import { supabase } from '@/utils/supabase';

export default function AddCategory() {
  const { session } = useAuthContext();

  return (
    <CategoryForm
      title="Add Category"
      submitLabel="Save Category"
      onSave={(fields) =>
        supabase.from('categories').insert({ ...fields, user_id: session!.user.id })
      }
    />
  );
}
