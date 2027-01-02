import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddToRow, isMove, type AddTo } from '@/components/add-to-row';
import { AmountBand } from '@/components/amount-band';
import { AmountKeypad } from '@/components/amount-keypad';
import { Icon } from '@/components/icon';
import { RepeatRow, type RecentExpense } from '@/components/repeat-row';
import { ThemedText } from '@/components/themed-text';
import { DateField } from '@/components/ui/DateField';
import { RaisedButton } from '@/components/ui/RaisedButton';
import { Fonts, type Theme } from '@/constants/theme';
import { CompactFormContext } from '@/hooks/use-compact-form';
import { useTheme } from '@/hooks/use-theme';
import { formatAmountInput } from '@/utils/amount';
import { calculate, formatSum, hasOperator, pressKey } from '@/utils/calculator';
import { formatCurrency } from '@/utils/format';

/*
 * Heights of the screen, without the system's bars and the rows only some forms have, below which:
 * the keypad and the categories don't fit together even when compact, so scrolling hides it,
 */
const SHORT_SCREEN = 656;
/** the header, keypad and fields are made more compact, */
const COMPACT_SCREEN = 748;
/** and the same to make room for recent expenses above the keypad. */
const ROOMY_REPEAT_SCREEN = 804;
/** Recent expenses don't fit, even when compact. */
const REPEAT_SCREEN = 712;
/** Height the row for choosing where to add an expense takes. */
const ADD_TO_HEIGHT = 58;

type Props<T extends RecentExpense> = {
  title: string;
  /** The amount as typed, such as "99.50". Only read on the first render. */
  initialAmount: string;
  /** Gets the result whenever the sum changes; empty when nothing is typed. */
  onAmountChange: (amount: string) => void;
  amountError?: string;
  /** Leave both out for an amount without a date. */
  date?: Date;
  onDateChange?: (date: Date) => void;
  dateLabel?: string;
  /** For a payment that is still to come. */
  canBeFuture?: boolean;
  /** Shows where an expense goes, above the fields and on the save button. */
  addTo?: Pick<AddTo, 'places' | 'value' | 'from'> & { onChange: (id: string) => void };
  /** The chosen category's icon, which also colours the top of the screen. */
  categoryIcon?: string;
  /**
   * For a form longer than the screen: scrolling puts the keypad away to make room, and tapping
   * the amount brings it back.
   */
  isLong?: boolean;
  /** Height of the rows this form has besides the merchant, note and categories. */
  extraHeight?: number;
  /**
   * For a new expense: recent ones, offered until an amount is typed. Fill in the other fields
   * from the chosen one in `onRepeat`; the amount is done here, just before.
   */
  recent?: T[];
  onRepeat?: (expense: T) => void;
  /**
   * What to do about something missing besides the amount, such as "Choose a category". The save
   * button is grey and says this until it is done.
   */
  missing?: string | false;
  /** The save button's words, given the amount. Otherwise "Save ₹99 to Personal". */
  describeSave?: (amount: string) => string;
  isSubmitting: boolean;
  onSubmit: () => void;
  /** Shows a delete button in the header. */
  onDelete?: () => void;
  /** What screen readers call the delete button. */
  deleteLabel?: string;
  scrollRef?: RefObject<ScrollViewInstance | null>;
  children: ReactNode;
};

/** Layout for a form about an amount, such as an expense: the amount and its keypad, with fields between. */
export function AmountFormScreen<T extends RecentExpense>({
  title,
  initialAmount,
  onAmountChange,
  amountError,
  date,
  onDateChange,
  dateLabel = 'Date',
  canBeFuture = false,
  addTo,
  categoryIcon,
  isLong = false,
  recent = [],
  onRepeat,
  extraHeight = 0,
  missing,
  describeSave,
  isSubmitting,
  onSubmit,
  onDelete,
  deleteLabel = 'Delete',
  scrollRef,
  children,
}: Props<T>) {
  const theme = useTheme();
  const styles = createStyles(theme);
  // What is left for the rest of the form.
  const insets = useSafeAreaInsets();
  const { height: screenHeight, fontScale } = useWindowDimensions();
  const height =
    screenHeight -
    insets.top -
    insets.bottom -
    (addTo ? ADD_TO_HEIGHT : 0) -
    extraHeight -
    // Larger text makes the two rows of category names taller.
    64 * Math.max(fontScale - 1, 0);
  const isShort = height < SHORT_SCREEN;
  const hasRepeat = !!onRepeat && height >= REPEAT_SCREEN;
  // The same before the recent ones load and after choosing one, so that nothing jumps.
  const isCompact = height < (hasRepeat ? ROOMY_REPEAT_SCREEN : COMPACT_SCREEN);
  const canHideKeypad = isLong || isShort;
  const [sum, setSum] = useState(initialAmount);
  // With an amount, a long form is mostly about its other fields, so it starts without the keypad.
  const [isKeypadOpen, setIsKeypadOpen] = useState(!isLong || !initialAmount);
  const isTyping = useIsKeyboardShown();
  const ownScroller = useRef<ScrollViewInstance>(null);
  const scroller = scrollRef ?? ownScroller;

  // Opening a part that makes the form long puts the keypad away, and closing it brings it back.
  const [wasLong, setWasLong] = useState(isLong);
  if (isLong !== wasLong) {
    setWasLong(isLong);
    setIsKeypadOpen(!isLong);
  }

  function changeSum(next: string) {
    setSum(next);
    const result = calculate(next);
    onAmountChange(result === null ? '' : formatAmountInput(result));
  }

  const result = calculate(sum);
  const amount = hasOperator(sum) ? formatCurrency(result ?? 0) : `₹${sum ? formatSum(sum) : '0'}`;
  const place = addTo?.places.find(({ id }) => id === addTo.value);
  const hasAmount = !!result && result > 0;
  const needsPlace = !!addTo && !place;

  // On a short screen the form's own rows are behind the keypad, so it makes way for them once
  // the rest is filled in.
  const [wasMissing, setWasMissing] = useState(!!missing);
  if (!!missing !== wasMissing) {
    setWasMissing(!!missing);
    if (!missing && hasAmount && isShort && extraHeight > 0) setIsKeypadOpen(false);
  }

  const nextStep = needsPlace
    ? 'Choose where to add it'
    : !hasAmount
      ? 'Enter an amount'
      : missing || null;

  const saveLabel =
    place && isMove(addTo)
      ? `Move to ${place.name}`
      : describeSave
        ? describeSave(formatCurrency(result ?? 0))
        : `Save ${formatCurrency(result ?? 0)}${place && !addTo?.from ? ` to ${place.name}` : ''}`;

  function pressSave() {
    if (!nextStep) {
      if (canHideKeypad) setIsKeypadOpen(false);
      onSubmit();
      return;
    }
    // Brings what is missing into view.
    Keyboard.dismiss();
    if (!needsPlace && !hasAmount) {
      setIsKeypadOpen(true);
    } else {
      if (canHideKeypad) setIsKeypadOpen(false);
      scroller.current?.scrollTo({ y: 0 });
    }
  }

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.screen}
      >
        <AmountBand
          title={title}
          categoryIcon={categoryIcon}
          isCompact={isCompact}
          actions={
            (date || onDelete) && (
              <>
                {date && onDateChange && (
                  <DateField
                    label={dateLabel}
                    isCompact
                    value={date}
                    onChange={onDateChange}
                    maximumDate={canBeFuture ? undefined : new Date()}
                  />
                )}
                {onDelete && (
                  <TouchableOpacity
                    style={styles.headerButton}
                    onPress={onDelete}
                    accessibilityRole="button"
                    accessibilityLabel={deleteLabel}
                  >
                    <Icon name="delete" size={25} color={theme.onHero} />
                  </TouchableOpacity>
                )}
              </>
            )
          }
        >
          <Pressable
            style={[styles.amount, isCompact && styles.amountCompact]}
            onPress={() => {
              Keyboard.dismiss();
              setIsKeypadOpen(true);
            }}
            accessible
            accessibilityLabel={`Amount, ${amount}`}
            accessibilityHint="Shows the number keys"
            accessibilityLiveRegion="polite"
          >
            <ThemedText style={styles.sum} numberOfLines={1} ellipsizeMode="head">
              {hasOperator(sum) ? formatSum(sum) : ' '}
            </ThemedText>
            <View style={styles.totalRow}>
              <ThemedText
                style={[styles.total, isCompact && styles.totalCompact, !sum && styles.totalEmpty]}
                numberOfLines={1}
                adjustsFontSizeToFit
                maxFontSizeMultiplier={1.2}
              >
                {amount}
              </ThemedText>
              {/* Without the keypad in view, shows that the amount can be changed. */}
              {!isKeypadOpen && <Icon name="edit" size={22} color={theme.onHero} />}
            </View>
            {amountError && (
              <ThemedText style={styles.amountError} accessibilityRole="alert">
                {amountError}
              </ThemedText>
            )}
          </Pressable>
        </AmountBand>

        <ScrollView
          ref={scroller}
          style={styles.screen}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onScrollBeginDrag={canHideKeypad ? () => setIsKeypadOpen(false) : undefined}
        >
          {addTo && (
            <View style={styles.addTo}>
              <AddToRow {...addTo} />
            </View>
          )}
          <CompactFormContext value={isCompact}>{children}</CompactFormContext>
        </ScrollView>

        <SafeAreaView edges={['bottom']} style={styles.footer}>
          {onRepeat && hasRepeat && !sum && isKeypadOpen && !isTyping && (
            <RepeatRow
              expenses={recent}
              onChoose={(expense) => {
                changeSum(formatAmountInput(expense.amount));
                onRepeat(expense);
              }}
            />
          )}
          {isKeypadOpen && !isTyping && (
            <AmountKeypad
              onPress={(key) => changeSum(pressKey(sum, key))}
              onClear={() => changeSum('')}
              isCompact={isCompact}
            />
          )}
          <RaisedButton
            label={nextStep ?? saveLabel}
            onPress={pressSave}
            isBusy={isSubmitting}
            isMuted={!!nextStep}
          />
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
}

/** Whether the phone's own keyboard is up, such as for typing a note. */
function useIsKeyboardShown() {
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    const isIos = Platform.OS === 'ios';
    const show = Keyboard.addListener(isIos ? 'keyboardWillShow' : 'keyboardDidShow', () =>
      setIsShown(true),
    );
    const hide = Keyboard.addListener(isIos ? 'keyboardWillHide' : 'keyboardDidHide', () =>
      setIsShown(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return isShown;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.background,
    },
    headerButton: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    amount: {
      paddingLeft: 24,
      // Leaves the right side to the category's icon.
      paddingRight: 124,
      paddingTop: 6,
    },
    amountCompact: {
      paddingTop: 0,
    },
    sum: {
      fontSize: 16,
      lineHeight: 22,
      fontWeight: '600',
      color: theme.onHero,
    },
    totalRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    total: {
      flexShrink: 1,
      fontFamily: Fonts.heading,
      fontSize: 64,
      lineHeight: 80,
      fontWeight: '700',
      color: theme.onHero,
    },
    totalCompact: {
      fontSize: 42,
      lineHeight: 52,
    },
    totalEmpty: {
      opacity: 0.55,
    },
    amountError: {
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '700',
      color: theme.onHero,
    },
    content: {
      paddingHorizontal: 20,
      paddingBottom: 16,
      gap: 14,
    },
    addTo: {
      // Joins the note's row, as one list.
      marginBottom: -14,
    },
    footer: {
      paddingHorizontal: 20,
      paddingBottom: 10,
      gap: 8,
    },
  });
