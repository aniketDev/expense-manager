import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { findAdded, matchBills } from './match-bills.ts';

const pay = (key: string, merchant: string, amount: number, day: string) => ({
  key,
  merchant,
  amount,
  day,
});
const bill = (name: string, amount: number, next_date: string, repeat = 'monthly') => ({
  title: name,
  merchant: null as string | null,
  amount,
  next_date,
  repeat,
});

test('the same merchant and amount is sure, by merchant or note', () => {
  const netflix = { ...bill('', 649, '2027-01-05'), title: null, merchant: 'Netflix' };
  const gym = bill('Gym', 900, '2027-01-05');
  const matches = matchBills(
    [pay('a', 'NETFLIX ', 649, '2027-01-07'), pay('b', 'gym', 900, '2027-01-03')],
    [gym, netflix],
  );
  assert.deepEqual(matches.get('a'), { bill: netflix, isSure: true });
  assert.deepEqual(matches.get('b'), { bill: gym, isSure: true });
});

test('only one of them the same has to be asked', () => {
  const power = bill('City Power', 1200, '2027-01-05');
  const rent = bill('Rent', 15000, '2027-01-05');
  const matches = matchBills(
    [
      pay('a', 'City Power', 1342.5, '2027-01-05'),
      pay('b', 'RAVI TEST', 15000, '2027-01-05'),
      pay('c', 'Cafe', 90, '2027-01-05'),
    ],
    [rent, power],
  );
  assert.deepEqual(matches.get('a'), { bill: power, isSure: false });
  assert.deepEqual(matches.get('b'), { bill: rent, isSure: false });
  assert.equal(matches.has('c'), false);
});

test('matches up to 7 days either side, and 3 for weekly ones', () => {
  const isMatched = (day: string, repeat: string) =>
    matchBills([pay('a', 'X', 50, day)], [bill('X', 50, '2027-01-10', repeat)]).size === 1;
  assert.ok(isMatched('2027-01-03', 'monthly') && isMatched('2027-01-17', 'monthly'));
  assert.ok(!isMatched('2027-01-02', 'monthly') && !isMatched('2027-01-18', 'never'));
  assert.ok(isMatched('2027-01-13', 'weekly') && !isMatched('2027-01-14', 'weekly'));
});

test('a bill is given to one payment: a sure one first, then the closest', () => {
  const rent = bill('Rent', 500, '2027-01-10');
  const far = pay('far', '', 500, '2027-01-15');
  const near = pay('near', '', 500, '2027-01-11');
  const sure = pay('sure', 'Rent', 500, '2027-01-16');
  assert.deepEqual([...matchBills([far, near], [rent]).keys()], ['near']);
  assert.deepEqual([...matchBills([far, near, sure], [rent]).keys()], ['sure']);
});

test('finds an expense added before, a few days apart only at the same merchant', () => {
  const expense = { amount: 649, merchant: 'Netflix', expense_date: '2027-01-05' };
  const find = (merchant: string, amount: number, day: string) =>
    findAdded({ merchant, amount, day }, [expense]);
  assert.equal(find('', 649, '2027-01-05'), expense);
  assert.equal(find('netflix', 649, '2027-01-08'), expense);
  assert.equal(find('netflix', 649, '2027-01-09'), undefined);
  assert.equal(find('Other', 649, '2027-01-06'), undefined);
  assert.equal(find('netflix', 650, '2027-01-05'), undefined);
});

test('can not save, log or send what a message says', () => {
  const code = readFileSync(new URL('./match-bills.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(
    code,
    /^import|\bimport\(|\brequire\(|\bfetch\(|XMLHttpRequest|WebSocket|console\./m,
  );
});
