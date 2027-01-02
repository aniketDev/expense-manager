import assert from 'node:assert/strict';
import { test } from 'node:test';

import { describeSync, type SyncState } from './sync-status.ts';

const describe = (state: Partial<SyncState> = {}) =>
  describeSync({
    waiting: 0,
    isConnected: true,
    hasFailed: false,
    hasSynced: true,
    hasGuestData: false,
    ...state,
  });

test('never says everything is saved while changes are waiting', () => {
  for (const isConnected of [true, false]) {
    for (const hasFailed of [true, false]) {
      for (const hasSynced of [true, false]) {
        const { kind, title } = describe({ waiting: 1, isConnected, hasFailed, hasSynced });
        assert.notEqual(kind, 'saved');
        assert.match(title, /\b1 change\b/);
      }
    }
  }
});

test('says whether changes are on their way or wait for a connection', () => {
  assert.equal(describe({ waiting: 3 }).title, 'Saving 3 changes to your account…');
  const offline = describe({ waiting: 3, isConnected: false, hasFailed: true });
  assert.equal(offline.title, '3 changes not in your account yet');
});

test('with nothing waiting, mentions being offline only once connecting failed', () => {
  assert.deepEqual(describe(), {
    kind: 'saved',
    title: 'Everything is saved to your account',
    detail: undefined,
  });
  assert.equal(describe({ isConnected: false }).detail, undefined);
  assert.match(describe({ isConnected: false, hasFailed: true }).detail ?? '', /offline/);
});

test('does not say "everything" next to data kept apart, or before the first sync', () => {
  assert.match(describe({ hasGuestData: true }).title, /^Everything else/);
  assert.equal(describe({ hasSynced: false }).kind, 'busy');
  assert.equal(describe({ hasSynced: false, isConnected: false, hasFailed: true }).kind, 'waiting');
});
