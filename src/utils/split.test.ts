import assert from 'node:assert/strict';
import { test } from 'node:test';

import { equalShares, toPaise } from './split.ts';

test('equal shares add up to the amount, to the paisa', () => {
  for (const amount of [100, 0.01, 1234.57, 99999.99]) {
    const shares = equalShares(amount, ['a', 'b', 'c']);
    assert.equal(
      shares.reduce((sum, share) => sum + toPaise(share.amount), 0),
      toPaise(amount),
    );
  }
  assert.deepEqual(equalShares(100, ['a', 'b', 'c']), [
    { member_id: 'a', amount: 33.34, percent: null },
    { member_id: 'b', amount: 33.33, percent: null },
    { member_id: 'c', amount: 33.33, percent: null },
  ]);
});

test('someone alone in a group pays all of it', () => {
  assert.deepEqual(equalShares(250.5, ['a']), [{ member_id: 'a', amount: 250.5, percent: null }]);
});
