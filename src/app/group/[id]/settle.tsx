import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { Alert, StyleSheet, View } from 'react-native';
import { z } from 'zod';

import { FormScreen } from '@/components/form-screen';
import { ModalLoadState } from '@/components/modal-load-state';
import { ThemedText } from '@/components/themed-text';
import { Chip } from '@/components/ui/Chip';
import { DateField } from '@/components/ui/DateField';
import { FormInput } from '@/components/ui/FormInput';
import { useGroup, type Group } from '@/hooks/use-groups';
import { useTheme } from '@/hooks/use-theme';
import { amountSchema, parseAmount } from '@/utils/amount';
import { toDateString } from '@/utils/date';
import { supabase } from '@/utils/supabase';

const schema = z
  .object({
    from: z.string().min(1, 'Choose who paid'),
    to: z.string().min(1, 'Choose who was paid'),
    amount: amountSchema,
    date: z.date(),
  })
  .refine(({ from, to }) => from !== to, {
    path: ['to'],
    message: 'Choose someone other than the person who paid',
  });

/** Records a payment between two members, such as paying back what someone is owed. */
export default function SettleUp() {
  const { id, from, to, amount } = useLocalSearchParams<{
    id: string;
    from?: string;
    to?: string;
    amount?: string;
  }>();
  const { group, error, reload, userId } = useGroup(id);

  if (!group || !userId)
    return <ModalLoadState title="Record Payment" error={error} onRetry={reload} />;

  return (
    <SettleForm
      group={group}
      userId={userId}
      from={from ?? ''}
      to={to ?? ''}
      amount={amount ?? ''}
    />
  );
}

type FormProps = { group: Group; userId: string; from: string; to: string; amount: string };

function SettleForm({ group, userId, from, to, amount }: FormProps) {
  const theme = useTheme();
  const router = useRouter();
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { from, to, amount, date: new Date() },
  });

  const nameOf = (memberId: string) => {
    const member = group.members.find(({ id }) => id === memberId);
    return member?.user_id === userId ? 'You' : (member?.display_name ?? '');
  };

  const onSubmit = handleSubmit(async (values) => {
    const { error } = await supabase.from('group_settlements').insert({
      group_id: group.id,
      from_member: values.from,
      to_member: values.to,
      amount: parseAmount(values.amount),
      settled_on: toDateString(values.date),
    });
    if (error) {
      Alert.alert('Could not record payment', error.message);
      return;
    }
    router.back();
  });

  const memberPicker = (name: 'from' | 'to', label: string) => (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState: { error } }) => (
        <View style={styles.section}>
          <ThemedText style={[styles.label, { color: theme.textSecondary }]}>{label}</ThemedText>
          <View style={styles.chips} accessibilityRole="radiogroup">
            {group.members.map((member) => (
              <Chip
                key={member.id}
                label={nameOf(member.id)}
                isSelected={field.value === member.id}
                onPress={() => field.onChange(member.id)}
              />
            ))}
          </View>
          {error && (
            <ThemedText style={[styles.error, { color: theme.error }]}>{error.message}</ThemedText>
          )}
        </View>
      )}
    />
  );

  return (
    <FormScreen
      title="Record Payment"
      submitLabel="Record Payment"
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
    >
      <ThemedText style={{ color: theme.textSecondary }}>
        Record money paid outside the app, such as by UPI or cash. It changes the balances; no money
        is sent.
      </ThemedText>
      {memberPicker('from', 'Paid by')}
      {memberPicker('to', 'Paid to')}
      <FormInput
        control={control}
        name="amount"
        label="Amount"
        icon="currency-rupee"
        placeholder="0.00"
        keyboardType="decimal-pad"
      />
      <Controller
        control={control}
        name="date"
        render={({ field }) => (
          <DateField
            label="Date"
            value={field.value}
            onChange={field.onChange}
            maximumDate={new Date()}
          />
        )}
      />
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
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  error: {
    fontSize: 12,
    marginLeft: 4,
  },
});
