import { useSyncExternalStore } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { BirdAvatar } from '@/components/ui/BirdAvatar';
import { RaisedButton } from '@/components/ui/RaisedButton';
import { Fonts, type Theme } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { closeDialog, getOpenDialog, subscribeToDialogs, type Dialog } from '@/utils/dialog';

/** Two buttons with longer labels than this go above each other. */
const SIDE_BY_SIDE_LENGTH = 12;

/** Draws what `showDialog` shows. Mounted once, in the root layout. */
export function DialogHost() {
  const dialog = useSyncExternalStore(subscribeToDialogs, getOpenDialog);
  return dialog ? <DialogSheet key={dialog.id} dialog={dialog} /> : null;
}

function DialogSheet({ dialog }: { dialog: Dialog }) {
  const { id, title, message, buttons, cancelable = true } = dialog;
  const theme = useTheme();
  const styles = createStyles(theme);
  const { bottom } = useSafeAreaInsets();
  const { height, fontScale } = useWindowDimensions();

  const cancel = buttons.find(({ style }) => style === 'cancel');
  const others = buttons.filter((button) => button !== cancel);
  const isDanger = others.some(({ style }) => style === 'destructive');
  const picture = dialog.picture ?? (isDanger ? 'delete' : cancel ? 'bird' : 'alert');
  const isSideBySide =
    buttons.length === 2 &&
    fontScale <= 1.15 &&
    buttons.every(({ text }) => text.length <= SIDE_BY_SIDE_LENGTH);

  function dismiss() {
    if (cancelable) closeDialog(id, cancel);
  }

  const cancelButton = cancel && (
    <View style={isSideBySide && styles.half}>
      <TouchableOpacity
        style={styles.cancel}
        onPress={() => closeDialog(id, cancel)}
        accessibilityRole="button"
      >
        <ThemedText style={styles.cancelLabel} numberOfLines={1} maxFontSizeMultiplier={1.4}>
          {cancel.text}
        </ThemedText>
      </TouchableOpacity>
    </View>
  );

  return (
    <Modal
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={dismiss}
    >
      <Pressable
        style={styles.backdrop}
        onPress={dismiss}
        disabled={!cancelable}
        accessible={cancelable}
        accessibilityRole="button"
        accessibilityLabel="Close"
      />
      <Animated.View
        entering={SlideInDown.duration(250)}
        style={[styles.sheet, { maxHeight: height * 0.85, paddingBottom: bottom + 16 }]}
        accessibilityViewIsModal
      >
        {/* Scrolls only if large text makes it too tall. */}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          alwaysBounceVertical={false}
        >
          {picture === 'bird' ? (
            <BirdAvatar size={72} />
          ) : (
            <View style={[styles.picture, isDanger && styles.dangerPicture]}>
              <Icon
                name={picture}
                size={34}
                color={isDanger ? theme.onErrorContainer : theme.onSecondaryContainer}
              />
            </View>
          )}
          <ThemedText
            style={styles.title}
            accessibilityRole="header"
            accessibilityLiveRegion="assertive"
          >
            {title}
          </ThemedText>
          {!!message && <ThemedText style={styles.message}>{message}</ThemedText>}
        </ScrollView>

        <View style={[styles.buttons, isSideBySide && styles.sideBySide]}>
          {isSideBySide && cancelButton}
          {others.map((button) => (
            <View key={button.text} style={isSideBySide && styles.half}>
              <RaisedButton
                label={button.text}
                isDanger={button.style === 'destructive'}
                onPress={() => closeDialog(id, button)}
              />
            </View>
          ))}
          {!isSideBySide && cancelButton}
        </View>
      </Animated.View>
    </Modal>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    backdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor: theme.scrim,
    },
    sheet: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      paddingTop: 28,
      paddingHorizontal: 24,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      backgroundColor: theme.backgroundCard,
    },
    scroll: {
      flexGrow: 0,
    },
    content: {
      alignItems: 'center',
    },
    picture: {
      width: 72,
      height: 72,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 36,
      backgroundColor: theme.secondaryContainer,
    },
    dangerPicture: {
      backgroundColor: theme.errorContainer,
    },
    title: {
      marginTop: 14,
      fontFamily: Fonts.heading,
      fontSize: 24,
      lineHeight: 34,
      fontWeight: '600',
      textAlign: 'center',
    },
    message: {
      marginTop: 4,
      fontSize: 16,
      lineHeight: 23,
      textAlign: 'center',
      color: theme.textSecondary,
    },
    buttons: {
      gap: 12,
      marginTop: 22,
    },
    sideBySide: {
      flexDirection: 'row',
    },
    half: {
      flex: 1,
    },
    cancel: {
      height: 54,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 16,
      borderRadius: 19,
      backgroundColor: theme.secondaryContainer,
    },
    cancelLabel: {
      fontFamily: Fonts.heading,
      fontSize: 20,
      lineHeight: 30,
      fontWeight: '600',
      color: theme.onSecondaryContainer,
    },
  });
