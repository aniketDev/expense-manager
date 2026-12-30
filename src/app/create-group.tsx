import { useRouter } from 'expo-router';
import { useRef } from 'react';

import { GroupForm } from '@/components/group-form';
import { toBudgetAmount } from '@/utils/group';
import { supabase } from '@/utils/supabase';

export default function CreateGroup() {
  const router = useRouter();
  const newGroupId = useRef<string | null>(null);

  return (
    <GroupForm
      title="New group"
      submitLabel="Create group"
      onSave={async ({ name, period, budget, members }) => {
        // One call creates the group, adds the user, and adds everyone else, or does nothing.
        const { data, error } = await supabase.rpc('create_group', {
          p_name: name,
          p_budget_period: period,
          // The generated type says number, but the function accepts null for no budget.
          p_budget_amount: toBudgetAmount(budget) as number,
          p_members: members,
        });
        newGroupId.current = data;
        return { error };
      }}
      onSaved={() => router.replace(`/group/${newGroupId.current}?isNew=true`)}
    />
  );
}
