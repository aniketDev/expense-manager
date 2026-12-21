import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { getCategoryIcon } from '@/constants/category-icons';
import type { Expense } from '@/hooks/use-monthly-expenses';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/utils/format';

export function ExpenseRow({ expense }: { expense: Expense }) {
  const theme = useTheme();
  const router = useRouter();
  const { id, amount, category, description } = expense;

  return (
    <TouchableOpacity
      onPress={() => router.push(`/personal/expense/${id}`)}
      accessibilityRole="button"
      accessibilityHint="Edit or delete this expense"
      style={[
        styles.card,
        { backgroundColor: theme.backgroundCard, borderColor: theme.surfaceContainerHigh },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: category.color + '33' }]}>
        <MaterialIcons name={getCategoryIcon(category.icon)} size={24} color={theme.text} />
      </View>
      <View style={styles.info}>
        <ThemedText style={styles.title} numberOfLines={1}>
          {description || category.name}
        </ThemedText>
        {description && (
          <ThemedText style={[styles.category, { color: theme.textSecondary }]} numberOfLines={1}>
            {category.name}
          </ThemedText>
        )}
      </View>
      <ThemedText style={styles.amount}>{formatCurrency(amount)}</ThemedText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
  },
  category: {
    fontSize: 12,
  },
  amount: {
    fontSize: 16,
    fontWeight: '700',
  },
});
