import { useNetworkState, type NetworkState } from 'expo-network';

/** Offline only when the phone says so; unknown counts as online. */
export const isOffline = ({ isConnected, isInternetReachable }: NetworkState) =>
  isConnected === false || isInternetReachable === false;

/** Whether the phone has no internet connection right now. */
export function useIsOffline() {
  return isOffline(useNetworkState());
}
