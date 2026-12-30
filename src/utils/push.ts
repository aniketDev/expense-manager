import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { supabase } from '@/utils/supabase';

/** The phone's address for push notifications, kept while an account's messages come to it. */
const TOKEN_KEY = 'spendnest.push-token';
/** Also named in the messages Supabase sends; see `private.notify` in the migrations. */
const CHANNEL = 'groups';

/** The user this phone was registered for since the app started. */
let registeredFor: string | null = null;

/** Android needs the channel before a message arrives. */
export async function prepareGroupChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Groups',
    importance: AndroidImportance.HIGH,
  });
}

async function register(userId: string) {
  const projectId: string | undefined = Constants.expoConfig?.extra?.eas?.projectId;
  if (registeredFor === userId || !projectId) return;
  const { granted } = await Notifications.getPermissionsAsync();
  if (!granted) return;

  await prepareGroupChannel();
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  // Kept first, so that signing out can always remove it.
  await AsyncStorage.setItem(TOKEN_KEY, token);
  const { error } = await supabase.rpc('register_push_token', { p_token: token });
  if (error) throw error;
  registeredFor = userId;
}

async function forget() {
  registeredFor = null;
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  if (!token) return;
  const { error } = await supabase.rpc('remove_push_token', { p_token: token });
  if (error) throw error;
  await AsyncStorage.removeItem(TOKEN_KEY);
}

// One at a time, so that signing out and in again can't end in the wrong order.
let queue: Promise<void> = Promise.resolve();

/**
 * Sends the signed-in user's group notifications to this phone if it allows them, or stops them
 * once nobody is signed in. Never throws: without a connection, the next call tries again.
 */
export function syncPushToken(userId: string | undefined) {
  queue = queue
    .then(() => (userId ? register(userId) : forget()))
    .catch((error) => console.warn('Updating push notifications failed', error));
  return queue;
}
