import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { Keyboard, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

import { CategoryIcon } from '@/components/category-icon';
import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Fonts, type Theme } from '@/constants/theme';
import { useCompactForm } from '@/hooks/use-compact-form';
import { useTheme } from '@/hooks/use-theme';
import {
  MERCHANT_MAX_LENGTH,
  merchantKey,
  suggestMerchants,
  type KnownMerchant,
} from '@/utils/merchant';

const SUGGESTED = 5;
const NOTE_MAX_LENGTH = 100;

type Props<T extends FieldValues> = {
  control: Control<T>;
  notePlaceholder: string;
  /** Merchants to suggest, latest first. */
  merchants?: KnownMerchant[];
  categoryId?: string;
  /** A known merchant also chooses its category, unless the user has chosen one. */
  onCategoryChange?: (id: string) => void;
  /** The fields below, which make room for the suggestions. */
  children: ReactNode;
};

/**
 * An expense's optional merchant and note, as two buttons that show what was typed. Pressing one
 * turns the row into its text field. The form needs the fields `merchant` and `title`.
 */
export function MerchantNoteFields<T extends FieldValues & { merchant: string; title: string }>({
  control,
  notePlaceholder,
  merchants = [],
  categoryId,
  onCategoryChange,
  children,
}: Props<T>) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const isCompact = useCompactForm();
  const { field: merchant } = useController({ control, name: 'merchant' as FieldPath<T> });
  const { field: note } = useController({ control, name: 'title' as FieldPath<T> });
  const [editing, setEditing] = useState<'merchant' | 'note' | null>(null);
  // The category a merchant chose, which another merchant may change again.
  const suggestedCategory = useRef('');

  // Putting the keyboard away, such as with Android's back button, is also being done.
  const finish = useEffectEvent(() => setEditing(null));
  useEffect(() => {
    if (!editing) return;
    const hide = Keyboard.addListener('keyboardDidHide', () => finish());
    return () => hide.remove();
  }, [editing]);

  function changeMerchant(name: string) {
    merchant.onChange(name);
    const known = merchants.find((other) => merchantKey(other.name) === merchantKey(name));
    if (known && onCategoryChange && (!categoryId || categoryId === suggestedCategory.current)) {
      suggestedCategory.current = known.category.id;
      onCategoryChange(known.category.id);
    }
  }

  const suggestions =
    editing === 'merchant' ? suggestMerchants(merchants, merchant.value, SUGGESTED) : [];
  const typed = merchantKey(merchant.value);
  const value: string = editing === 'merchant' ? merchant.value : note.value;
  const change = editing === 'merchant' ? changeMerchant : note.onChange;

  return (
    <>
      <View>
        <View style={[styles.row, isCompact && styles.rowCompact]}>
          {editing ? (
            <View style={styles.field}>
              <Icon
                name={editing === 'merchant' ? 'shop' : 'note'}
                size={20}
                color={theme.accent}
              />
              <TextInput
                key={editing}
                style={styles.input}
                autoFocus
                accessibilityLabel={`${editing === 'merchant' ? 'Merchant' : 'Note'}, optional`}
                placeholder={editing === 'merchant' ? 'Where you paid' : notePlaceholder}
                placeholderTextColor={theme.textMuted}
                maxLength={editing === 'merchant' ? MERCHANT_MAX_LENGTH : NOTE_MAX_LENGTH}
                autoCapitalize={editing === 'merchant' ? 'words' : 'sentences'}
                returnKeyType="done"
                value={value}
                onChangeText={change}
                onBlur={() => setEditing(null)}
              />
              {value !== '' && (
                <TouchableOpacity
                  style={styles.clear}
                  onPress={() => change('')}
                  accessibilityRole="button"
                  accessibilityLabel="Clear"
                >
                  <Icon name="close" size={20} color={theme.textSecondary} />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.done}
                onPress={() => setEditing(null)}
                accessibilityRole="button"
              >
                <ThemedText style={styles.doneText}>Done</ThemedText>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <FieldButton
                label="Merchant"
                icon="shop"
                value={merchant.value}
                onPress={() => setEditing('merchant')}
              />
              <FieldButton
                label="Note"
                icon="note"
                value={note.value}
                onPress={() => setEditing('note')}
              />
            </>
          )}
        </View>

        {suggestions.map(({ name, category }) => {
          const at = typed ? name.toLowerCase().indexOf(typed) : 0;
          return (
            <TouchableOpacity
              key={name}
              style={styles.suggestion}
              onPress={() => {
                changeMerchant(name);
                setEditing(null);
              }}
              accessibilityRole="button"
              accessibilityLabel={`${name}, ${category.name}`}
            >
              <CategoryIcon name={category.icon} size={32} />
              <ThemedText style={styles.name} numberOfLines={1}>
                {name.slice(0, at)}
                <ThemedText style={styles.match}>{name.slice(at, at + typed.length)}</ThemedText>
                {name.slice(at + typed.length)}
              </ThemedText>
              <ThemedText style={styles.category} numberOfLines={1}>
                {category.name}
              </ThemedText>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Hidden rather than removed, so that the fields stay as they were. */}
      <View style={[styles.below, suggestions.length > 0 && styles.hidden]}>{children}</View>
    </>
  );
}

type FieldButtonProps = { label: string; icon: IconName; value: string; onPress: () => void };

/** Opens an optional field: an outline to add it, or what was typed. */
function FieldButton({ label, icon, value, onPress }: FieldButtonProps) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const text = value.trim();

  return (
    <TouchableOpacity
      style={[styles.button, !!text && styles.buttonFilled]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={text ? `${label}, ${text}` : `Add ${label.toLowerCase()}`}
      accessibilityHint={text ? 'Changes it' : undefined}
    >
      <Icon
        name={text ? icon : 'add'}
        size={18}
        color={text ? theme.accent : theme.textSecondary}
      />
      <ThemedText style={[styles.buttonText, !text && styles.buttonEmpty]} numberOfLines={1}>
        {text || label}
      </ThemedText>
    </TouchableOpacity>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 62,
      borderBottomWidth: 1,
      borderBottomColor: theme.surfaceContainerHigh,
    },
    rowCompact: {
      minHeight: 54,
    },
    button: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      minHeight: 44,
      paddingHorizontal: 14,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: theme.border,
    },
    buttonFilled: {
      backgroundColor: theme.backgroundCard,
    },
    buttonText: {
      flexShrink: 1,
      fontSize: 15,
      fontWeight: '600',
    },
    buttonEmpty: {
      color: theme.textSecondary,
    },
    field: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      height: 46,
      paddingLeft: 14,
      borderRadius: 14,
      borderWidth: 2,
      borderColor: theme.accent,
      backgroundColor: theme.backgroundCard,
    },
    input: {
      flex: 1,
      height: '100%',
      paddingVertical: 0,
      fontFamily: Fonts.body,
      fontSize: 17,
      color: theme.text,
    },
    clear: {
      width: 40,
      height: '100%',
      // The field's gap is enough space on its left.
      marginRight: -10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    done: {
      height: '100%',
      justifyContent: 'center',
      paddingLeft: 8,
      paddingRight: 16,
    },
    doneText: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.accent,
    },
    suggestion: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      minHeight: 52,
      paddingVertical: 6,
      borderBottomWidth: 1,
      borderBottomColor: theme.surfaceContainerHigh,
    },
    name: {
      flex: 1,
      fontSize: 17,
    },
    match: {
      fontSize: 17,
      fontWeight: '700',
    },
    category: {
      maxWidth: '40%',
      fontSize: 14,
      color: theme.textSecondary,
    },
    below: {
      gap: 14,
    },
    hidden: {
      display: 'none',
    },
  });
