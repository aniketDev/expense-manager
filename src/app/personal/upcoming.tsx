import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NotificationAsk } from '@/components/notification-ask';
import { PlannedRow } from '@/components/planned-row';
import { ThemedText } from '@/components/themed-text';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Fonts, type Theme } from '@/constants/theme';
import type { PlannedPayment } from '@/data/personal/types';
import { useGroups } from '@/hooks/use-groups';
import { usePlannedGroupCategories } from '@/hooks/use-planned-group-categories';
import { usePlannedPayments } from '@/hooks/use-planned-payments';
import { useTheme } from '@/hooks/use-theme';
import { useToday } from '@/hooks/use-today';
import { listDueDates, type DueDate } from '@/utils/repeat-dates';

/** Payments to come: those due, to mark as paid or skip, then the next date of each. */
export default function Upcoming() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const today = useToday();
  const { payments, error, reload } = usePlannedPayments();
  const { groups } = useGroups();
  const groupCategories = usePlannedGroupCategories(payments);
  // Rows opened or closed by hand. Those that can be paid now start open.
  const [toggled, setToggled] = useState<string[]>([]);
  const { due, later } = listDueDates(payments ?? [], today);

  function renderRow({ payment, date, isNext }: DueDate<PlannedPayment>) {
    const key = `${payment.id}:${date}`;
    const startsOpen = isNext && date <= today;
    return (
      <PlannedRow
        key={key}
        payment={payment}
        date={date}
        today={today}
        isNext={isNext}
        group={groups?.find(({ id }) => id === payment.group_id)}
        groupCategory={groupCategories.find(({ id }) => id === payment.group_category_id)}
        isOpen={startsOpen !== toggled.includes(key)}
        onPress={() =>
          setToggled((keys) =>
            keys.includes(key) ? keys.filter((other) => other !== key) : [...keys, key],
          )
        }
      />
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title="Upcoming"
        rightIcon="add"
        rightLabel="Add an upcoming payment"
        onRightPress={() => router.push('/personal/add-planned')}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {!!payments?.length && (
          <NotificationAsk
            askedKey="spendnest.asked-due-reminders"
            title="Be reminded when it is due"
            text="Get a notification on the day a payment is due. You can change the time under Notifications in your profile."
          />
        )}
        {error && (
          <TouchableOpacity onPress={reload} accessibilityRole="button">
            <ThemedText style={styles.error}>
              Could not load your payments. Tap to try again.
            </ThemedText>
          </TouchableOpacity>
        )}
        {!payments && !error && <ActivityIndicator color={theme.accent} style={styles.loading} />}
        {payments?.length === 0 && (
          <View style={styles.empty}>
            <ThemedText style={styles.emptyTitle}>Nothing coming up</ThemedText>
            <ThemedText style={styles.emptyText}>
              Tap + to add a bill or something that repeats, such as rent. It only counts as spent
              once you mark it as paid.
            </ThemedText>
          </View>
        )}
        {due.length > 0 && (
          <View>
            <SectionHeader title="Due" />
            {due.map(renderRow)}
          </View>
        )}
        {later.length > 0 && (
          <View>
            <SectionHeader title="Coming up" />
            {later.map(renderRow)}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      paddingHorizontal: 20,
      paddingBottom: 40,
      gap: 16,
    },
    error: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.error,
    },
    loading: {
      marginTop: 48,
    },
    empty: {
      alignItems: 'center',
      gap: 8,
      marginTop: 64,
      paddingHorizontal: 16,
    },
    emptyTitle: {
      fontFamily: Fonts.heading,
      fontSize: 21,
      lineHeight: 30,
      fontWeight: '600',
    },
    emptyText: {
      textAlign: 'center',
      color: theme.textSecondary,
    },
  });
