import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { StyleSheet } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { ModalLoadState } from '@/components/modal-load-state';
import { ThemedText } from '@/components/themed-text';
import { FormInput } from '@/components/ui/FormInput';
import { useGroup, type GroupMember } from '@/hooks/use-groups';
import { showDialog } from '@/utils/dialog';
import { memberSchema } from '@/utils/group';
import { supabase } from '@/utils/supabase';

const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';

/** Adds a person to a group, or edits one without an account when `memberId` is given. */
export default function MemberScreen() {
  const { id, memberId } = useLocalSearchParams<{ id: string; memberId?: string }>();
  const { group, error, reload, isOwner } = useGroup(id);
  const title = memberId ? 'Edit member' : 'Add member';

  if (!group) return <ModalLoadState title={title} error={error} onRetry={reload} />;
  if (!isOwner) {
    return (
      <ModalLoadState
        title={title}
        error="Only the person who created this group can change its members."
        onRetry={reload}
      />
    );
  }

  const member = memberId ? group.members.find((member) => member.id === memberId) : undefined;
  if (memberId && (!member || member.user_id)) {
    return (
      <ModalLoadState title={title} error="This member can't be changed here." onRetry={reload} />
    );
  }

  return <MemberForm title={title} groupId={id} member={member} />;
}

type FormProps = { title: string; groupId: string; member?: GroupMember };

function MemberForm({ title, groupId, member }: FormProps) {
  const router = useRouter();
  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(memberSchema),
    defaultValues: { name: member?.display_name ?? '', email: member?.email ?? '' },
  });

  const onSubmit = handleSubmit(async ({ name, email }) => {
    const fields = { display_name: name, email: email || null };
    const { error } = member
      ? await supabase.from('group_members').update(fields).eq('id', member.id)
      : await supabase.from('group_members').insert({ ...fields, group_id: groupId });

    if (error?.code === UNIQUE_VIOLATION) {
      setError('email', { message: 'Someone in this group already has this email' });
      return;
    }
    if (error) {
      showDialog('Could not save member', error.message);
      return;
    }
    router.back();
  });

  function handleRemove() {
    showDialog(`Remove ${member!.display_name}?`, 'They are taken out of this group.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('group_members').delete().eq('id', member!.id);
          if (error) {
            showDialog(
              'Could not remove member',
              error.code === FOREIGN_KEY_VIOLATION
                ? `${member!.display_name} is part of an expense or payment in this group. Delete or change those first.`
                : error.message,
            );
            return;
          }
          router.back();
        },
      },
    ]);
  }

  return (
    <FormScreen
      title={title}
      submitLabel={member ? 'Save changes' : 'Add member'}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      onDelete={member && handleRemove}
      deleteLabel="Remove member"
    >
      <FormInput
        control={control}
        name="name"
        label="Name"
        icon="person"
        placeholder="e.g. Ravi"
        autoCapitalize="words"
        maxLength={50}
      />
      <FormInput
        control={control}
        name="email"
        label="Email (optional)"
        icon="mail"
        placeholder="ravi@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <ThemedText style={styles.hint}>
        Once they confirm this email in SpendNest, they’re invited to join the group and see its
        expenses.
      </ThemedText>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  hint: {
    marginTop: -8,
    fontSize: 13,
    opacity: 0.6,
  },
});
