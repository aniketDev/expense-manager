import { useRouter } from 'expo-router';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { IconBadge } from '@/components/ui/IconBadge';
import { useBankMessages } from '@/hooks/use-bank-messages';
import { useTheme } from '@/hooks/use-theme';
import { countPayments, sumPayments } from '@/utils/bank-summary';
import { formatCurrency } from '@/utils/format';

/** On Home: the payments waiting for a review, or the offer to find them. Else nothing. */
export function BankMessagesCard() {
  const theme = useTheme();
  const router = useRouter();
  const { isAvailable, since, isOfferClosed, closeOffer, payments } = useBankMessages();
  const cardStyle = [
    styles.card,
    { borderColor: theme.border, backgroundColor: theme.backgroundCard },
  ];

  if (payments.length > 0) {
    return (
      <TouchableOpacity
        style={[cardStyle, styles.review]}
        onPress={() => router.push('/review-payments')}
        accessibilityRole="button"
      >
        <IconBadge icon="message" />
        <View style={styles.text}>
          <ThemedText style={styles.title}>{countPayments(payments.length)} to review</ThemedText>
          <ThemedText style={[styles.description, { color: theme.textSecondary }]}>
            {formatCurrency(sumPayments(payments))} from your bank messages
          </ThemedText>
        </View>
        <Icon name="chevron-right" size={24} color={theme.textSecondary} />
      </TouchableOpacity>
    );
  }

  if (!isAvailable || since || isOfferClosed) return null;
  return (
    <View style={[cardStyle, styles.offer]}>
      <View style={styles.row}>
        <IconBadge icon="message" />
        <View style={styles.text}>
          <ThemedText style={styles.title}>Add expenses from bank messages</ThemedText>
          <ThemedText style={[styles.description, { color: theme.textSecondary }]}>
            SpendNest can find your payments. You choose which ones to add.
          </ThemedText>
        </View>
      </View>
      <View style={styles.buttons}>
        <TouchableOpacity style={styles.button} onPress={closeOffer} accessibilityRole="button">
          <ThemedText style={[styles.buttonLabel, { color: theme.textSecondary }]}>
            Not now
          </ThemedText>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.button}
          onPress={() => router.push('/bank-messages')}
          accessibilityRole="button"
        >
          <ThemedText style={[styles.buttonLabel, { color: theme.accent }]}>
            See how it works
          </ThemedText>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 20,
  },
  review: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
  },
  offer: {
    paddingTop: 14,
    paddingBottom: 6,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  text: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
  },
  description: {
    marginTop: 2,
    fontSize: 15,
    lineHeight: 20,
  },
  buttons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 12,
  },
  button: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  buttonLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
});
