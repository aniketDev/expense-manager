import { useRouter } from 'expo-router';
import { useEffect, useState, type ReactNode, type Ref } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from 'react-native';
import Animated, { useAnimatedStyle, withTiming, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddToRow, type AddTo } from '@/components/add-to-row';
import { AmountKeypad } from '@/components/amount-keypad';
import { CategoryIcon } from '@/components/category-icon';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { DateField } from '@/components/ui/DateField';
import { RaisedButton } from '@/components/ui/RaisedButton';
import { WaveEdge } from '@/components/ui/WaveEdge';
import { getCategoryTint } from '@/constants/category-colors';
import { CATEGORY_ICONS } from '@/constants/category-icons';
import { Fonts, type Theme } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatAmountInput } from '@/utils/amount';
import { calculate, formatSum, hasOperator, pressKey } from '@/utils/calculator';
import { formatCurrency } from '@/utils/format';

/** Screens shorter than this can't show the keypad and the categories together. */
const SHORT_SCREEN = 740;
/** Height the row for choosing where to add an expense takes. */
const ADD_TO_HEIGHT = 58;

type Props = {
  title: string;
  /** The amount as typed, such as "99.50". Only read on the first render. */
  initialAmount: string;
  /** Gets the result whenever the sum changes; empty when nothing is typed. */
  onAmountChange: (amount: string) => void;
  amountError?: string;
  /** Leave both out for an amount without a date. */
  date?: Date;
  onDateChange?: (date: Date) => void;
  /** For a new expense: shows where it goes, above the fields and on the save button. */
  addTo?: Pick<AddTo, 'places' | 'value'> & { onChange: (id: string) => void; error?: string };
  /** The chosen category's icon, which also colours the top of the screen. */
  categoryIcon?: string;
  /**
   * For a form longer than the screen: scrolling puts the keypad away to make room, and tapping
   * the amount brings it back.
   */
  isLong?: boolean;
  isSubmitting: boolean;
  onSubmit: () => void;
  /** Shows a delete button in the header. */
  onDelete?: () => void;
  /** What screen readers call the delete button. */
  deleteLabel?: string;
  scrollRef?: Ref<ScrollViewInstance>;
  children: ReactNode;
};

/** Layout for a form about an amount, such as an expense: the amount and its keypad, with fields between. */
export function AmountFormScreen({
  title,
  initialAmount,
  onAmountChange,
  amountError,
  date,
  onDateChange,
  addTo,
  categoryIcon,
  isLong = false,
  isSubmitting,
  onSubmit,
  onDelete,
  deleteLabel = 'Delete',
  scrollRef,
  children,
}: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isShort = useWindowDimensions().height < SHORT_SCREEN + (addTo ? ADD_TO_HEIGHT : 0);
  const canHideKeypad = isLong || isShort;
  const [sum, setSum] = useState(initialAmount);
  // With an amount, a long form is mostly about its other fields, so it starts without the keypad.
  const [isKeypadOpen, setIsKeypadOpen] = useState(!isLong || !initialAmount);
  const isTyping = useIsKeyboardShown();

  function changeSum(next: string) {
    setSum(next);
    const result = calculate(next);
    onAmountChange(result === null ? '' : formatAmountInput(result));
  }

  const result = calculate(sum);
  const amount = hasOperator(sum) ? formatCurrency(result ?? 0) : `₹${sum ? formatSum(sum) : '0'}`;
  const place = addTo?.places.find(({ id }) => id === addTo.value);
  const saveLabel = result && result > 0 ? `Save ${formatCurrency(result)}` : 'Save';
  const icon = categoryIcon ? CATEGORY_ICONS[categoryIcon] : undefined;
  const tint = icon ? getCategoryTint(icon.color) : theme.hero;
  const bandColor = useAnimatedStyle(() => ({
    backgroundColor: withTiming(tint, { duration: 250 }),
  }));

  return (
    <View style={styles.screen}>
      {/* The band is pale in both modes, so the status bar needs dark icons. */}
      {Platform.OS === 'android' && <StatusBar barStyle="dark-content" />}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.screen}
      >
        <Animated.View style={[styles.band, { paddingTop: insets.top }, bandColor]}>
          <WaveEdge />
          {categoryIcon && (
            <View style={styles.bandIcon} pointerEvents="none">
              <View style={styles.dot} />
              <Animated.View key={categoryIcon} entering={ZoomIn.duration(220)}>
                <View style={styles.tilt}>
                  <CategoryIcon name={categoryIcon} size={88} />
                </View>
              </Animated.View>
            </View>
          )}

          <View style={styles.header}>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <Icon name="close" size={26} color={theme.onHero} />
            </TouchableOpacity>
            <ThemedText style={styles.title} accessibilityRole="header" numberOfLines={1}>
              {title}
            </ThemedText>
            {date && onDateChange && (
              <DateField
                label="Date"
                isCompact
                value={date}
                onChange={onDateChange}
                maximumDate={new Date()}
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
            {/* Keeps the title in the middle when nothing is on its right. */}
            {!date && !onDelete && <View style={styles.headerButton} />}
          </View>

          <Pressable
            style={[styles.amount, isShort && styles.amountShort]}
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
            <ThemedText
              style={[styles.total, isShort && styles.totalShort, !sum && styles.totalEmpty]}
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1.2}
            >
              {amount}
            </ThemedText>
            {amountError && (
              <ThemedText style={styles.amountError} accessibilityRole="alert">
                {amountError}
              </ThemedText>
            )}
          </Pressable>
        </Animated.View>

        <ScrollView
          ref={scrollRef}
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
          {children}
        </ScrollView>

        <SafeAreaView edges={['bottom']} style={styles.footer}>
          {isKeypadOpen && !isTyping && (
            <AmountKeypad
              onPress={(key) => changeSum(pressKey(sum, key))}
              onClear={() => changeSum('')}
              isCompact={isShort}
            />
          )}
          <RaisedButton
            label={place ? `${saveLabel} to ${place.name}` : saveLabel}
            onPress={() => {
              if (canHideKeypad) setIsKeypadOpen(false);
              onSubmit();
            }}
            isBusy={isSubmitting}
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
    band: {
      paddingBottom: 34,
    },
    bandIcon: {
      position: 'absolute',
      right: -2,
      bottom: 20,
      width: 108,
      height: 108,
      borderRadius: 54,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.heroGlow,
    },
    dot: {
      position: 'absolute',
      left: -32,
      top: -14,
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: theme.heroGlow,
    },
    tilt: {
      transform: [{ rotate: '10deg' }],
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      paddingTop: 6,
    },
    headerButton: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      flexShrink: 1,
      textAlign: 'center',
      fontFamily: Fonts.heading,
      fontSize: 21,
      lineHeight: 32,
      fontWeight: '600',
      color: theme.onHero,
    },
    amount: {
      paddingLeft: 24,
      // Leaves the right side to the category's icon.
      paddingRight: 124,
      paddingTop: 6,
    },
    amountShort: {
      paddingTop: 0,
    },
    sum: {
      fontSize: 16,
      lineHeight: 22,
      fontWeight: '600',
      color: theme.onHero,
    },
    total: {
      fontFamily: Fonts.heading,
      fontSize: 64,
      lineHeight: 80,
      fontWeight: '700',
      color: theme.onHero,
    },
    totalShort: {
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
