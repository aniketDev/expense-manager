import assert from 'node:assert/strict';
import { test } from 'node:test';

import { differentExpenses } from './merchant.ts';

const expense = (merchant: string | null, title: string | null, category = 'Food') => ({
  merchant,
  title,
  category: { id: category, name: category },
});

test('offers each expense once, the latest, and none without a name', () => {
  const cafe = expense('Cafe', 'Lunch');
  const wifi = expense(null, 'Wifi', 'Utilities');
  const gift = expense('Cafe', null, 'Gifts');
  const list = [cafe, expense(null, null), expense(' cafe', 'Dinner'), wifi, gift];
  assert.deepEqual(differentExpenses(list, 6), [cafe, wifi, gift]);
  assert.deepEqual(differentExpenses(list, 2), [cafe, wifi]);
});
