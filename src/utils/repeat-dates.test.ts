import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dueDates, listDueDates, nextDueDate, type Repeat } from './repeat-dates.ts';

const plan = (start_date: string, repeat: Repeat, end_date: string | null = null) => ({
  start_date,
  next_date: start_date,
  repeat,
  end_date,
});

test('a single payment is due once', () => {
  assert.deepEqual(dueDates(plan('2027-01-05', 'never'), '2027-12-31'), ['2027-01-05']);
  assert.equal(nextDueDate(plan('2027-01-05', 'never'), '2027-01-05'), null);
});

test('monthly on the 31st uses the last day of shorter months, then the 31st again', () => {
  assert.deepEqual(dueDates(plan('2027-01-31', 'monthly'), '2027-05-31'), [
    '2027-01-31',
    '2027-02-28',
    '2027-03-31',
    '2027-04-30',
    '2027-05-31',
  ]);
});

test('weekly crosses months and years', () => {
  assert.deepEqual(dueDates(plan('2026-12-22', 'weekly'), '2027-01-05'), [
    '2026-12-22',
    '2026-12-29',
    '2027-01-05',
  ]);
});

test('yearly on 29 February returns to it in leap years', () => {
  const leap = plan('2028-02-29', 'yearly');
  assert.equal(nextDueDate(leap, '2028-02-29'), '2029-02-28');
  assert.equal(nextDueDate(leap, '2031-02-28'), '2032-02-29');
});

test('nothing is due after the end date, which counts itself', () => {
  const ending = plan('2027-01-10', 'monthly', '2027-03-10');
  assert.equal(dueDates(ending, '2027-12-31').length, 3);
  assert.equal(nextDueDate(ending, '2027-03-10'), null);
});

test('missed dates are each listed, from the oldest not paid or skipped', () => {
  const rent = { ...plan('2026-09-01', 'monthly'), next_date: '2026-11-01' };
  assert.deepEqual(dueDates(rent, '2027-01-02'), ['2026-11-01', '2026-12-01', '2027-01-01']);
  assert.deepEqual(dueDates(rent, '2026-10-31'), []);
});

test('lists what is due, then the next date of each payment', () => {
  const rent = { ...plan('2026-09-01', 'monthly'), next_date: '2026-12-01' };
  const bill = plan('2027-01-02', 'never');
  const gym = plan('2027-01-20', 'monthly');
  const { due, later } = listDueDates([gym, rent, bill], '2027-01-02');
  assert.deepEqual(
    due.map(({ payment, date, isNext }) => [payment, date, isNext]),
    [
      [rent, '2026-12-01', true],
      [rent, '2027-01-01', false],
      [bill, '2027-01-02', true],
    ],
  );
  assert.deepEqual(
    later.map(({ payment, date, isNext }) => [payment, date, isNext]),
    [
      [gym, '2027-01-20', true],
      [rent, '2027-02-01', false],
    ],
  );
});
