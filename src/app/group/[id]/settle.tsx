import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';

import { AmountFormScreen } from '@/components/amount-form-screen';
import { ModalLoadState } from '@/components/modal-load-state';
import { ThemedText } from '@/components/themed-text';
import { Chip } from '@/components/ui/Chip';
import { useGroup, type Group } from '@/hooks/use-groups';
import { useTheme } from '@/hooks/use-theme';
import { amountSchema, parseAmount } from '@/utils/amount';
import { toDateString } from '@/utils/date';
import { showDialog } from '@/utils/dialog';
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
    return <ModalLoadState title="Record payment" error={error} onRetry={reload} />;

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
    setValue,
    handleSubmit,
    formState: { isSubmitting, isSubmitted, errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { from, to, amount, date: new Date() },
  });

  const [date, payer, payee] = useWatch({ control, name: ['date', 'from', 'to'] });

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
      showDialog('Could not record payment', error.message);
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
    <AmountFormScreen
      title="Record payment"
      initialAmount={amount}
      onAmountChange={(next) => setValue('amount', next, { shouldValidate: isSubmitted })}
      amountError={errors.amount?.message}
      date={date}
      onDateChange={(next) => setValue('date', next)}
      missing={(!payer || !payee || payer === payee) && 'Choose two people'}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
    >
      <ThemedText style={[styles.note, { color: theme.textSecondary }]}>
        Record money paid outside the app, such as by UPI or cash. It changes the balances; no money
        is sent.
      </ThemedText>
      {memberPicker('from', 'Paid by')}
      {memberPicker('to', 'Paid to')}
    </AmountFormScreen>
  );
}

const styles = StyleSheet.create({
  note: {
    paddingTop: 8,
    fontSize: 15,
    lineHeight: 21,
  },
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
