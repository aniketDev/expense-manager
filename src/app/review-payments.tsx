import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  type ScrollViewInstance,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddToRow, PERSONAL } from '@/components/add-to-row';
import { AmountBand } from '@/components/amount-band';
import { BirdScene } from '@/components/bird-scene';
import { CategoryPicker } from '@/components/category-picker';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { RaisedButton } from '@/components/ui/RaisedButton';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { Fonts, type Theme } from '@/constants/theme';
import type { PlannedPayment } from '@/data/personal/types';
import { useBankMessages } from '@/hooks/use-bank-messages';
import { useBankReview, type PaymentToReview } from '@/hooks/use-bank-review';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { useTheme } from '@/hooks/use-theme';
import { describeSender } from '@/utils/bank-message';
import { describeReview } from '@/utils/bank-summary';
import { warnIfGroupOverBudget, warnIfOverBudget } from '@/utils/budget-warning';
import { formatDayLabel, formatTime } from '@/utils/date';
import { showDialog } from '@/utils/dialog';
import { formatCurrency } from '@/utils/format';
import { describeExpense } from '@/utils/merchant';
import { plannedName } from '@/utils/planned';
import { fromPaise, splitEqually, toPaise } from '@/utils/split';

/** The next payment appears under the same buttons, so a second quick tap must not reach it. */
const PAUSE_MS = 400;
/** How much of a message shows before it is pressed. */
const MESSAGE_LINES = 4;

/** Goes through the payments found in bank messages, one at a time. Nothing is added unasked. */
export default function ReviewPayments() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const store = usePersonalStore();
  const { isAvailable, actions, startReview } = useBankMessages();
  const review = useBankReview();
  const { items, ready, categories, groups } = review;
  const [isAdding, setIsAdding] = useState(false);
  const isBusy = useRef(false);
  const scroller = useRef<ScrollViewInstance>(null);

  useEffect(() => startReview(), [startReview]);

  async function run(action: () => string | null | Promise<string | null>) {
    if (isBusy.current) return;
    isBusy.current = true;
    const error = await action();
    if (error) showDialog('Something went wrong', `${error}\n\nPlease try again.`);
    setTimeout(() => {
      isBusy.current = false;
    }, PAUSE_MS);
  }

  async function add(payments: PaymentToReview[]) {
    // Saving in a group takes a moment, as it is done online.
    setIsAdding(payments.some(({ group }) => group));
    const error = await review.add(payments);
    setIsAdding(false);
    return error;
  }

  function addOne(payment: PaymentToReview) {
    run(async () => {
      const error = await add([payment]);
      if (!error && payment.categoryId) {
        const expense = {
          amount: Number(payment.amount),
          category_id: payment.categoryId,
          expense_date: payment.day,
        };
        // Not awaited: the next payment shows while the check runs.
        if (payment.group) warnIfGroupOverBudget(payment.group, expense);
        else warnIfOverBudget(store, expense);
      }
      return error;
    });
  }

  function skip(payments: PaymentToReview[]) {
    run(() => {
      review.skip(payments);
      return null;
    });
  }

  if (!isAvailable || !items) {
    return (
      <View style={[styles.screen, styles.loading]}>
        <ActivityIndicator color={theme.accent} />
      </View>
    );
  }

  const last = actions.at(-1);
  if (items.length === 0) {
    return (
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[
          styles.done,
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
        ]}
      >
        <View style={styles.picture}>
          <BirdScene scene="nest" width={220} />
        </View>
        <ThemedText style={styles.doneTitle} accessibilityRole="header">
          All reviewed
        </ThemedText>
        <ThemedText style={styles.doneText}>{describeReview(actions)}</ThemedText>
        <RaisedButton label="Done" onPress={() => router.back()} />
        {last && (
          <TextButton
            label={
              last.payments.length === 1
                ? 'Undo the last one'
                : `Undo the last ${last.payments.length}`
            }
            onPress={() => run(review.undo)}
          />
        )}
      </ScrollView>
    );
  }

  const [payment] = items;
  const category = categories?.find(({ id }) => id === payment.categoryId);
  const amount = formatCurrency(Number(payment.amount));
  const reviewed = actions.reduce((sum, { payments }) => sum + payments.length, 0);
  // Only the day is known when the message gives another one than it arrived on.
  const hasTime = payment.paidAt.getTime() === payment.receivedAt.getTime();
  const paidBill = payment.bill?.isChosen ? payment.bill.bill : undefined;
  const isBillCategory =
    !!category &&
    category.id === (payment.group ? paidBill?.group_category_id : paidBill?.category?.id);
  const usual = categories?.find(({ id }) => id === payment.usualCategoryId);

  // The payment on screen has a button of its own.
  const canAddReady = ready.some(({ key }) => key !== payment.key);

  function edit() {
    router.push({
      pathname: '/personal/add-expense',
      params: {
        payment: payment.key,
        merchant: payment.merchant,
        place: payment.group?.id ?? PERSONAL,
        ...(paidBill && { bill: paidBill.id, billDate: paidBill.next_date }),
        ...(category && { categoryName: category.name, categoryIcon: category.icon }),
      },
    });
  }

  return (
    <View style={styles.screen}>
      <AmountBand
        title={`${reviewed + 1} of ${reviewed + items.length}`}
        categoryIcon={category?.icon}
        icon="message"
        isCompact
        actions={
          <TouchableOpacity style={styles.edit} onPress={edit} accessibilityRole="button">
            <Icon name="edit" size={20} color={theme.onHero} />
            <ThemedText style={styles.editLabel}>Edit</ThemedText>
          </TouchableOpacity>
        }
      >
        <Animated.View
          key={payment.key}
          entering={FadeIn.duration(200)}
          style={styles.payment}
          accessibilityLiveRegion="polite"
        >
          <ThemedText style={styles.merchant} numberOfLines={2}>
            {payment.merchant || 'Unknown merchant'}
          </ThemedText>
          <ThemedText
            style={styles.amount}
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.3}
          >
            {amount}
          </ThemedText>
          <ThemedText style={styles.when}>
            {formatDayLabel(payment.day)}
            {hasTime && `, ${formatTime(payment.receivedAt)}`}
          </ThemedText>
        </Animated.View>
      </AmountBand>

      <ScrollView
        ref={scroller}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View key={payment.key} entering={FadeIn.duration(200)}>
          <Message payment={payment} />

          {payment.bill && (
            <View style={styles.bill}>
              <SwitchRow
                label={payment.bill.isChosen ? 'Pays your bill' : 'Is this your bill?'}
                description={describeBill(payment.bill.bill)}
                isOn={payment.bill.isChosen}
                onChange={(isChosen) => review.chooseBill(payment.key, isChosen)}
              />
            </View>
          )}

          {groups.length > 0 && (
            <AddToRow
              places={[{ id: PERSONAL, name: 'Personal' }, ...groups]}
              value={payment.group?.id ?? PERSONAL}
              onChange={(place) => review.choosePlace(payment.key, place)}
            />
          )}
          {payment.group && <SplitLine payment={payment} onPress={edit} />}

          <View style={styles.categoryHeader}>
            <ThemedText style={styles.categoryTitle}>Category</ThemedText>
            <ThemedText style={styles.categoryNote}>
              {isBillCategory
                ? 'From your bill'
                : !payment.merchant || !categories
                  ? ''
                  : !payment.isKnownMerchant
                    ? payment.group
                      ? 'New merchant in this group'
                      : 'New merchant'
                    : payment.categoryId === payment.usualCategoryId
                      ? 'Same as last time'
                      : ''}
            </ThemedText>
          </View>
          {categories ? (
            <CategoryPicker
              key={payment.group?.id ?? PERSONAL}
              // The usual one first; one chosen now stays where it was pressed.
              categories={usual ? [usual, ...categories.filter((c) => c !== usual)] : categories}
              value={payment.categoryId ?? ''}
              onChange={(id) => review.chooseCategory(payment, id)}
              onAdd={() =>
                router.push(
                  payment.group
                    ? `/group/${payment.group.id}/add-category`
                    : '/personal/add-category',
                )
              }
              isScrolling
            />
          ) : review.categoriesError ? (
            <TextButton
              label="Could not load categories. Tap to try again."
              onPress={review.reloadCategories}
            />
          ) : (
            <ActivityIndicator color={theme.accent} />
          )}
        </Animated.View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 8 }]}>
        <View style={styles.buttons}>
          <TouchableOpacity
            style={styles.skip}
            onPress={() => skip([payment])}
            accessibilityRole="button"
            accessibilityLabel="Skip this payment"
          >
            <ThemedText style={styles.skipLabel} maxFontSizeMultiplier={1.4}>
              Skip
            </ThemedText>
          </TouchableOpacity>
          <View style={styles.add}>
            <RaisedButton
              label={
                !category
                  ? 'Choose a category'
                  : payment.group
                    ? `Add to ${payment.group.name}`
                    : `Add ${amount}`
              }
              isMuted={!category}
              isBusy={isAdding}
              onPress={() => (category ? addOne(payment) : scroller.current?.scrollToEnd())}
            />
          </View>
        </View>
        <View style={styles.links}>
          <TextButton label="Skip all" isQuiet onPress={() => skip(items)} />
          {last && <TextButton label="Undo" onPress={() => run(review.undo)} />}
          {canAddReady ? (
            <TextButton
              label={`Add ${ready.length} ready`}
              hint="Adds the payments that have a category and were not added before"
              onPress={() => run(() => add(ready))}
            />
          ) : (
            <View style={styles.noLink} />
          )}
        </View>
      </View>
    </View>
  );
}

/** How a payment is shared in its group. Pressing it opens the form, where that can be changed. */
function SplitLine({ payment, onPress }: { payment: PaymentToReview; onPress: () => void }) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const count = payment.group?.members.length ?? 0;
  // Alone in a group, there is nobody to split with.
  if (count < 2) return null;
  const parts = splitEqually(toPaise(Number(payment.amount)), count);
  const isExact = parts[0] === parts[count - 1];

  return (
    <TouchableOpacity
      style={styles.split}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint="Opens the form, to change who paid or how it is split"
    >
      <ThemedText style={styles.splitText}>
        Paid by you · Split equally, {isExact ? '' : 'about '}
        {formatCurrency(fromPaise(parts[count - 1]))} each
      </ThemedText>
      <ThemedText style={styles.splitChange}>Change</ThemedText>
    </TouchableOpacity>
  );
}

/** What the bank wrote, so that the payment can be recognised. */
function Message({ payment }: { payment: PaymentToReview }) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const [isOpen, setIsOpen] = useState(false);
  const { maybeAdded } = payment;

  return (
    <View style={styles.message}>
      <Pressable
        onPress={() => setIsOpen(!isOpen)}
        accessibilityRole="button"
        accessibilityHint={isOpen ? 'Shows less of the message' : 'Shows the whole message'}
      >
        <View style={styles.sender}>
          <Icon name="message" size={18} color={theme.accent} />
          <ThemedText style={styles.senderName}>From {describeSender(payment.sender)}</ThemedText>
        </View>
        <ThemedText style={styles.body} numberOfLines={isOpen ? undefined : MESSAGE_LINES}>
          {payment.body.trim()}
        </ThemedText>
      </Pressable>
      {maybeAdded && (
        <ThemedText style={styles.maybeAdded}>
          You may have added this already: {formatCurrency(maybeAdded.amount)},{' '}
          {lowerFirst(formatDayLabel(maybeAdded.expense_date))}, {describeExpense(maybeAdded).name}
        </ThemedText>
      )}
    </View>
  );
}

/** Such as "Rent · ₹15,000 · due Tue, 5 Jan". */
const describeBill = (bill: PlannedPayment) =>
  [
    plannedName(bill, bill.category),
    formatCurrency(bill.amount),
    `due ${lowerFirst(formatDayLabel(bill.next_date))}`,
  ].join(' · ');

/** "today" and "yesterday" inside a sentence; dates stay as they are. */
const lowerFirst = (day: string) => (/\d/.test(day) ? day : day.toLowerCase());

type TextButtonProps = { label: string; onPress: () => void; hint?: string; isQuiet?: boolean };

function TextButton({ label, onPress, hint, isQuiet = false }: TextButtonProps) {
  const theme = useTheme();
  const styles = createStyles(theme);
  return (
    <TouchableOpacity
      style={styles.link}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint={hint}
    >
      <ThemedText
        style={[styles.linkLabel, { color: isQuiet ? theme.textSecondary : theme.accent }]}
      >
        {label}
      </ThemedText>
    </TouchableOpacity>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.background,
    },
    bill: {
      marginTop: 12,
      paddingHorizontal: 16,
      borderWidth: 1,
      borderRadius: 20,
      borderColor: theme.surfaceContainerHigh,
      backgroundColor: theme.backgroundCard,
    },
    loading: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    edit: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingRight: 8,
    },
    editLabel: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.onHero,
    },
    payment: {
      paddingTop: 8,
      paddingLeft: 24,
      // Leaves room for the category's picture.
      paddingRight: 112,
    },
    merchant: {
      fontSize: 18,
      lineHeight: 24,
      fontWeight: '700',
      color: theme.onHero,
    },
    amount: {
      fontFamily: Fonts.heading,
      fontSize: 44,
      lineHeight: 60,
      fontWeight: '700',
      color: theme.onHero,
    },
    when: {
      fontSize: 15,
      lineHeight: 20,
      fontWeight: '600',
      color: theme.onHero,
    },
    content: {
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: 8,
    },
    message: {
      paddingVertical: 12,
      paddingHorizontal: 14,
      borderWidth: 1,
      borderRadius: 16,
      borderColor: theme.border,
      backgroundColor: theme.backgroundCard,
    },
    sender: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    senderName: {
      flex: 1,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '700',
    },
    body: {
      marginTop: 4,
      fontSize: 14,
      lineHeight: 20,
      color: theme.textSecondary,
    },
    maybeAdded: {
      marginTop: 8,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: theme.surfaceContainerHigh,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '700',
      color: theme.budgetNearText,
    },
    split: {
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    splitText: {
      flex: 1,
      fontSize: 14,
      lineHeight: 20,
      color: theme.textSecondary,
    },
    splitChange: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.accent,
    },
    categoryHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 14,
      marginBottom: 8,
      marginHorizontal: 4,
    },
    categoryTitle: {
      fontSize: 15,
      lineHeight: 21,
      fontWeight: '700',
    },
    categoryNote: {
      fontSize: 15,
      lineHeight: 21,
      color: theme.textSecondary,
    },
    footer: {
      paddingHorizontal: 16,
      paddingTop: 8,
    },
    buttons: {
      flexDirection: 'row',
      gap: 12,
    },
    skip: {
      flex: 1,
      height: 54,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.secondaryContainer,
    },
    skipLabel: {
      fontFamily: Fonts.heading,
      fontSize: 20,
      lineHeight: 30,
      fontWeight: '600',
      color: theme.onSecondaryContainer,
    },
    add: {
      flex: 2,
    },
    links: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 4,
    },
    link: {
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 8,
    },
    linkLabel: {
      fontSize: 15,
      fontWeight: '700',
    },
    noLink: {
      width: 64,
    },
    done: {
      flexGrow: 1,
      justifyContent: 'center',
      width: '100%',
      maxWidth: 448,
      alignSelf: 'center',
      gap: 12,
      paddingHorizontal: 24,
    },
    picture: {
      alignItems: 'center',
      paddingTop: 28,
      paddingBottom: 24,
      borderRadius: 26,
      backgroundColor: theme.hero,
    },
    doneTitle: {
      marginTop: 16,
      fontFamily: Fonts.heading,
      fontSize: 28,
      lineHeight: 38,
      fontWeight: '700',
      textAlign: 'center',
    },
    doneText: {
      marginBottom: 16,
      textAlign: 'center',
      color: theme.textSecondary,
    },
  });
