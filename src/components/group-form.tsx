import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Chip } from '@/components/ui/Chip';
import { FormInput } from '@/components/ui/FormInput';
import type { Group } from '@/hooks/use-groups';
import { useTheme } from '@/hooks/use-theme';
import { formatAmountInput } from '@/utils/amount';
import { showDialog } from '@/utils/dialog';
import { BUDGET_PERIODS, groupSchema, type BudgetPeriod, type GroupFields } from '@/utils/group';

type Props = {
  title: string;
  submitLabel: string;
  /** The group being edited. Only read on the first render. Members are edited elsewhere. */
  group?: Group;
  onSave: (fields: GroupFields) => PromiseLike<{ error: { message: string } | null }>;
  /** Runs after a successful save. Closes the form if not given. */
  onSaved?: () => void;
  /** Shows a delete button in the header. */
  onDelete?: () => void;
};

/** Full-screen form for creating a group, with its first members, or editing one. */
export function GroupForm({ title, submitLabel, group, onSave, onSaved, onDelete }: Props) {
  const theme = useTheme();
  const router = useRouter();
  const isCreating = !group;

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(groupSchema),
    defaultValues: {
      name: group?.name ?? '',
      period: (group?.budget_period ?? 'monthly') as BudgetPeriod,
      budget: group?.budget_amount ? formatAmountInput(group.budget_amount) : '',
      members: [],
    },
  });
  const { fields: members, append, remove } = useFieldArray({ control, name: 'members' });
  // The people whose email field is open.
  const [withEmail, setWithEmail] = useState<string[]>([]);

  const onSubmit = handleSubmit(async (fields) => {
    const { error } = await onSave(fields);
    if (error) {
      showDialog('Could not save group', error.message);
      return;
    }
    if (onSaved) onSaved();
    else router.back();
  });

  return (
    <FormScreen
      title={title}
      submitLabel={submitLabel}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      onDelete={onDelete}
      deleteLabel="Delete group"
    >
      <FormInput
        control={control}
        name="name"
        label="Group name"
        icon="groups"
        placeholder="e.g. Goa trip"
        autoCapitalize="words"
        maxLength={50}
      />

      <Controller
        control={control}
        name="period"
        render={({ field }) => (
          <View style={styles.section}>
            <ThemedText style={[styles.label, { color: theme.textSecondary }]}>
              Budget period
            </ThemedText>
            <View style={styles.chips} accessibilityRole="radiogroup">
              {BUDGET_PERIODS.map(({ value, label }) => (
                <Chip
                  key={value}
                  label={label}
                  isSelected={field.value === value}
                  onPress={() => field.onChange(value)}
                />
              ))}
            </View>
            <ThemedText style={[styles.hint, { color: theme.textSecondary }]}>
              {BUDGET_PERIODS.find(({ value }) => value === field.value)?.hint}
            </ThemedText>
          </View>
        )}
      />

      <FormInput
        control={control}
        name="budget"
        label="Group budget (optional)"
        icon="wallet"
        placeholder="e.g. 20000"
        keyboardType="decimal-pad"
      />

      {isCreating && (
        <View style={styles.section}>
          <ThemedText style={[styles.label, { color: theme.textSecondary }]}>Members</ThemedText>
          <ThemedText style={[styles.hint, { color: theme.textSecondary }]}>
            You are added automatically. People you add don&apos;t need an account.
          </ThemedText>

          {members.map((member, index) => {
            const person = `Person ${index + 1}`;
            const hasEmail = withEmail.includes(member.id);
            return (
              <View key={member.id} style={styles.member}>
                <View style={styles.memberFields}>
                  <FormInput
                    control={control}
                    name={`members.${index}.name`}
                    label={`${person}, name`}
                    isLabelHidden
                    icon="person"
                    placeholder="Name"
                    autoCapitalize="words"
                    maxLength={50}
                    rightContent={
                      !hasEmail && (
                        <TouchableOpacity
                          style={styles.emailButton}
                          onPress={() => setWithEmail([...withEmail, member.id])}
                          accessibilityRole="button"
                          accessibilityLabel={`${person}, add email`}
                        >
                          <ThemedText style={[styles.emailText, { color: theme.accent }]}>
                            Add email
                          </ThemedText>
                        </TouchableOpacity>
                      )
                    }
                  />
                  {hasEmail && (
                    <FormInput
                      control={control}
                      name={`members.${index}.email`}
                      label={`${person}, email, optional`}
                      isLabelHidden
                      icon="mail"
                      placeholder="Email (optional)"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoFocus
                    />
                  )}
                </View>
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => remove(index)}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove person ${index + 1}`}
                >
                  <Icon name="close" size={22} color={theme.textSecondary} />
                </TouchableOpacity>
              </View>
            );
          })}

          <TouchableOpacity
            style={[styles.addButton, { borderColor: theme.border }]}
            onPress={() => append({ name: '', email: '' })}
            accessibilityRole="button"
          >
            <Icon name="person-add" size={20} color={theme.secondary} />
            <ThemedText style={[styles.addText, { color: theme.secondary }]}>
              Add a person
            </ThemedText>
          </TouchableOpacity>
        </View>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  hint: {
    fontSize: 13,
    marginLeft: 4,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  member: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 4,
  },
  memberFields: {
    flex: 1,
    gap: 8,
  },
  emailButton: {
    height: '100%',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  emailText: {
    fontSize: 14,
    fontWeight: '700',
  },
  removeButton: {
    width: 44,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  addText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
