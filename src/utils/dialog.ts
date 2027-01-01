import { Keyboard } from 'react-native';

export type DialogButton = {
  text: string;
  /** `cancel` is also what tapping outside or going back does. `destructive` is red. */
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
};

type DialogOptions = {
  /** `false` if one of the buttons has to be chosen. */
  cancelable?: boolean;
  /** Otherwise a bin with a red button, the bird with a question, and "!" with a message. */
  picture?: 'bird' | 'alert' | 'delete';
};

export type Dialog = DialogOptions & {
  id: number;
  title: string;
  message?: string;
  buttons: DialogButton[];
};

// Kept outside React, so that anything can show a dialog. `DialogHost` draws the first one.
let dialogs: Dialog[] = [];
let lastId = 0;
const listeners = new Set<() => void>();

function change(next: Dialog[]) {
  dialogs = next;
  listeners.forEach((listener) => listener());
}

/**
 * Shows a message or a question in the app's own style. Use it instead of React Native's `Alert`,
 * which it works like. Dialogs shown while one is open wait for it to close.
 */
export function showDialog(
  title: string,
  message?: string,
  buttons: DialogButton[] = [{ text: 'OK' }],
  options?: DialogOptions,
) {
  // It would cover the dialog.
  Keyboard.dismiss();
  lastId += 1;
  change([...dialogs, { ...options, id: lastId, title, message, buttons }]);
}

/** Closes a dialog with the button pressed, if any. Does nothing the second time. */
export function closeDialog(id: number, button?: DialogButton) {
  if (!dialogs.some((dialog) => dialog.id === id)) return;
  change(dialogs.filter((dialog) => dialog.id !== id));
  button?.onPress?.();
}

export function subscribeToDialogs(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const getOpenDialog = (): Dialog | undefined => dialogs[0];
