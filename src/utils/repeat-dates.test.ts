import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  amountDueIn,
  dueDates,
  lastDueDate,
  listDueDates,
  nextDueDate,
  nextReminders,
  paymentsLeft,
  type Repeat,
} from './repeat-dates.ts';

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

test('adds up what is still due in a month, without earlier or later dates', () => {
  const rent = { ...plan('2026-12-05', 'monthly'), amount: 15000.1 };
  const weekly = { ...plan('2027-01-15', 'weekly'), amount: 0.2 };
  const march = { ...plan('2027-03-01', 'never'), amount: 99 };
  // Rent on the 5th, and weekly on the 15th, 22nd and 29th.
  assert.equal(amountDueIn([rent, weekly, march], '2027-01-01'), 15000.7);
  assert.equal(amountDueIn([rent], '2027-02-01'), 15000.1);
});

test('reminds at the chosen time, and the day before if wanted', () => {
  const rent = plan('2027-01-31', 'monthly', '2027-03-01');
  const now = new Date(2027, 0, 30, 9, 30);
  const at = (dayBefore: boolean) =>
    nextReminders([rent], { hour: 9, minute: 0, dayBefore }, now, 30).map(({ at }) => at);
  assert.deepEqual(at(false), [new Date(2027, 0, 31, 9), new Date(2027, 1, 28, 9)]);
  // 9:00 on the 30th has passed.
  assert.deepEqual(at(true), [
    new Date(2027, 0, 31, 9),
    new Date(2027, 1, 27, 9),
    new Date(2027, 1, 28, 9),
  ]);
});

test('plans the soonest reminders first, up to the most allowed', () => {
  const yearly = plan('2027-06-01', 'yearly');
  const weekly = plan('2027-01-04', 'weekly');
  const now = new Date(2027, 0, 2);
  const time = { hour: 9, minute: 0, dayBefore: false };
  const few = nextReminders([yearly, weekly], time, now, 3);
  assert.deepEqual(
    few.map(({ date }) => date),
    ['2027-01-04', '2027-01-11', '2027-01-18'],
  );
  assert.ok(nextReminders([yearly], time, now, 3).length > 0);
});

test('a number of payments ends on the last one, and is counted back from it', () => {
  for (const repeat of ['weekly', 'monthly', 'yearly'] as const) {
    for (const count of [1, 2, 12, 999]) {
      const schedule = plan('2027-01-31', repeat);
      const end_date = lastDueDate(schedule, count);
      assert.equal(paymentsLeft({ ...schedule, end_date }), count);
    }
  }
  assert.equal(lastDueDate(plan('2027-01-31', 'monthly'), 2), '2027-02-28');
  assert.equal(lastDueDate(plan('2027-02-02', 'monthly'), 12), '2028-01-02');
});

test('counts from the next date, and keeps the 31st', () => {
  const schedule = { ...plan('2027-01-31', 'monthly'), next_date: '2027-02-28' };
  assert.equal(lastDueDate(schedule, 2), '2027-03-31');
  assert.equal(paymentsLeft({ ...schedule, end_date: '2027-04-15' }), 2);
  assert.equal(paymentsLeft(schedule), null);
  assert.equal(paymentsLeft(plan('2027-01-31', 'never')), 1);
});
