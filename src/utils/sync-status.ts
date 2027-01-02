/*
 * What Profile says about syncing. Imports nothing, so that Node's test runner can load it.
 */

export type SyncState = {
  /** Changes made on this phone that haven't reached the account. */
  waiting: number;
  isConnected: boolean;
  /** Connecting or sending failed, and hasn't worked since. */
  hasFailed: boolean;
  /** Whether the account's data has ever arrived on this phone. */
  hasSynced: boolean;
  /** What was recorded before signing in was kept apart from the account. */
  hasGuestData: boolean;
};

export type SyncMessage = {
  kind: 'saved' | 'busy' | 'waiting';
  title: string;
  detail?: string;
};

/** Never says that everything is saved while anything still has to be sent. */
export function describeSync(state: SyncState): SyncMessage {
  const { waiting, isConnected, hasFailed, hasSynced, hasGuestData } = state;
  if (waiting > 0) {
    const changes = `${waiting} ${waiting === 1 ? 'change' : 'changes'}`;
    if (!hasFailed) return { kind: 'busy', title: `Saving ${changes} to your account…` };
    const [they, are, upload] = waiting === 1 ? ['It', 'is', 'uploads'] : ['They', 'are', 'upload'];
    return {
      kind: 'waiting',
      title: `${changes} not in your account yet`,
      detail: `${they} ${are} kept on this phone and ${upload} by ${waiting === 1 ? 'itself' : 'themselves'} once there is a connection.`,
    };
  }
  const isOffline = !isConnected && hasFailed;
  if (!hasSynced) {
    return isOffline
      ? {
          kind: 'waiting',
          title: 'Could not reach your account',
          detail: 'Your expenses appear here once there is a connection.',
        }
      : { kind: 'busy', title: 'Getting your data from your account…' };
  }
  return {
    kind: 'saved',
    title: `Everything ${hasGuestData ? 'else ' : ''}is saved to your account`,
    detail: isOffline
      ? 'You are offline. Changes from your other devices appear once you are back.'
      : undefined,
  };
}
