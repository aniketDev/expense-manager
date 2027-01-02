import { useEffect, useEffectEvent, useRef } from 'react';
import {
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip } from '@/components/ui/Chip';
import type { Category } from '@/hooks/use-categories';
import { useIsOffline } from '@/hooks/use-is-offline';
import { useTheme } from '@/hooks/use-theme';

/** The user's own expenses, as a place to add one to; the other places are groups' ids. */
export const PERSONAL = 'personal';

/** How much of the next chip shows after the chosen one, as a hint that the row scrolls. */
const NEXT_SHOWN = 36;

/** What stays filled in when a new expense is switched to another place. */
export type ExpenseDraft = {
  amount: string;
  title: string;
  merchant: string;
  date: Date;
  /** Each place has its own categories, so the choice is carried over by name. */
  category?: Pick<Category, 'name' | 'icon'>;
  /** The category itself, when the place it belongs to is already known. */
  categoryId?: string;
  /** Filled in by the app, so that closing the form unchanged loses nothing. */
  isSuggested?: boolean;
};

/** Where an expense goes. */
export type AddTo = {
  /** Personal and the user's groups. */
  places: { id: string; name: string }[];
  /** The chosen place, or `null` until there is one. */
  value: string | null;
  /** Where an expense being edited is now. Choosing another place moves it. */
  from?: string;
  onChange: (id: string, draft: ExpenseDraft) => void;
};

/** Whether an expense being edited is going to another place. */
export const isMove = (addTo: Pick<AddTo, 'value' | 'from'> | undefined) =>
  addTo?.from !== undefined && addTo.value !== addTo.from;

type Props = {
  places: AddTo['places'];
  value: string | null;
  from?: string;
  onChange: (id: string) => void;
};

/** Chooses between Personal and the user's groups for an expense. */
export function AddToRow({ places, value, from, onChange }: Props) {
  const theme = useTheme();
  const isOffline = useIsOffline();
  // What the form's padding and the label leave for the chips.
  const rowWidth = useWindowDimensions().width - 80;
  const scroller = useRef<ScrollViewInstance>(null);
  const label = from === undefined ? 'Add to' : 'In';
  const message = !isOffline
    ? null
    : isMove({ value, from })
      ? 'You are offline. Moving an expense needs a connection.'
      : value && value !== PERSONAL
        ? 'You are offline. Group expenses can only be saved with a connection.'
        : null;

  return (
    <View>
      <View style={[styles.row, { borderBottomColor: theme.surfaceContainerHigh }]}>
        <ThemedText style={{ color: theme.textSecondary }}>{label}</ThemedText>
        <ScrollView
          ref={scroller}
          horizontal
          style={styles.scroller}
          contentContainerStyle={styles.chips}
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          accessibilityRole="radiogroup"
          accessibilityLabel={label}
        >
          {places.map(({ id, name }) => (
            <View
              key={id}
              style={styles.chip}
              // Keeps the chosen place in view when there are many groups.
              onLayout={
                id === value
                  ? ({ nativeEvent }) =>
                      scroller.current?.scrollTo({
                        x: Math.max(
                          nativeEvent.layout.x + nativeEvent.layout.width + NEXT_SHOWN - rowWidth,
                          0,
                        ),
                        animated: false,
                      })
                  : undefined
              }
            >
              <Chip
                label={name}
                isSelected={id === value}
                onPress={() => {
                  if (id !== value) onChange(id);
                }}
              />
            </View>
          ))}
        </ScrollView>
      </View>
      {message && (
        <ThemedText
          style={[styles.message, { color: theme.textSecondary }]}
          accessibilityRole="alert"
        >
          {message}
        </ThemedText>
      )}
    </View>
  );
}

/** Chooses the category that was picked in another place, once this place's categories load. */
export function useDraftCategory(
  draft: ExpenseDraft | undefined,
  categories: Category[] | null,
  onFound: (id: string) => void,
) {
  const isDone = useRef(false);
  const choose = useEffectEvent((id: string) => onFound(id));
  const id = draft?.categoryId;
  const name = draft?.category?.name.toLowerCase();

  useEffect(() => {
    if (isDone.current || !(id || name) || !categories) return;
    isDone.current = true;
    const match =
      categories.find((category) => category.id === id) ??
      categories.find((category) => category.name.toLowerCase() === name);
    if (match) choose(match.id);
  }, [id, name, categories]);
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 58,
    borderBottomWidth: 1,
  },
  scroller: {
    flex: 1,
    // To the edge of the form, which has a padding of 20.
    marginRight: -20,
  },
  chips: {
    gap: 8,
    paddingRight: 20,
  },
  chip: {
    maxWidth: 200,
  },
  message: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
});
