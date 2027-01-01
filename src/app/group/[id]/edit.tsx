import { useLocalSearchParams, useRouter } from 'expo-router';

import { GroupForm } from '@/components/group-form';
import { ModalLoadState } from '@/components/modal-load-state';
import { useGroup } from '@/hooks/use-groups';
import { showDialog } from '@/utils/dialog';
import { toBudgetAmount } from '@/utils/group';
import { supabase } from '@/utils/supabase';

export default function EditGroup() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { group, error, reload, isOwner } = useGroup(id);

  if (!group) return <ModalLoadState title="Edit group" error={error} onRetry={reload} />;
  if (!isOwner) {
    return (
      <ModalLoadState
        title="Edit group"
        error="Only the person who created this group can change it."
        onRetry={reload}
      />
    );
  }

  function handleDelete() {
    showDialog(
      `Delete ${group!.name}?`,
      'The group and its members are deleted for everyone. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase.from('groups').delete().eq('id', id);
            if (error) {
              showDialog('Could not delete group', error.message);
              return;
            }
            router.dismissTo('/groups');
          },
        },
      ],
    );
  }

  return (
    <GroupForm
      title="Edit group"
      submitLabel="Save changes"
      group={group}
      onSave={({ name, period, budget }) =>
        supabase
          .from('groups')
          .update({ name, budget_period: period, budget_amount: toBudgetAmount(budget) })
          .eq('id', id)
      }
      onDelete={handleDelete}
    />
  );
}
