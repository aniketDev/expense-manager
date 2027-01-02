import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { PlannedRow } from '@/components/planned-row';
import { SectionHeader } from '@/components/ui/SectionHeader';
import type { PlannedPayment } from '@/data/personal/types';
import type { Group } from '@/hooks/use-groups';
import { usePlannedGroupCategories } from '@/hooks/use-planned-group-categories';
import { useToday } from '@/hooks/use-today';
import { parseDateString, toDateString } from '@/utils/date';
import { listDueDates } from '@/utils/repeat-dates';

const COUNT = 3;
/** So that what was just paid and repeats monthly always shows. */
const DAYS_AHEAD = 31;

type Props = {
  /** `null` until they load. */
  payments: PlannedPayment[] | null;
  groups: Group[] | null;
};

/** Home's payments that are due or will be within a month. Shows nothing without any. */
export function HomeUpcoming({ payments, groups }: Props) {
  const router = useRouter();
  const today = useToday();
  const groupCategories = usePlannedGroupCategories(payments);

  const end = parseDateString(today);
  end.setDate(end.getDate() + DAYS_AHEAD);
  const lastDay = toDateString(end);
  const { due, later } = listDueDates(payments ?? [], today);
  // One row for each payment: its oldest date still to be paid.
  const shown = [...due, ...later]
    .filter(({ date, isNext }) => isNext && date <= lastDay)
    .slice(0, COUNT);

  if (shown.length === 0) return null;

  const openAll = () => router.push('/personal/upcoming');
  return (
    <View>
      <SectionHeader title="Upcoming" onSeeAll={openAll} />
      {shown.map(({ payment, date }) => (
        <PlannedRow
          key={payment.id}
          payment={payment}
          date={date}
          today={today}
          isNext
          group={groups?.find(({ id }) => id === payment.group_id)}
          groupCategory={groupCategories.find(({ id }) => id === payment.group_category_id)}
          onPress={openAll}
        />
      ))}
    </View>
  );
}
