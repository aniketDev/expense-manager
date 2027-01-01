import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import {
  describeSender,
  findPayment,
  joinSamePayments,
  type FoundPayment,
} from './bank-message.ts';

// Made-up messages in the wording banks use. Never add a real one: this repository is public.
const receivedAt = new Date(2027, 0, 2, 18, 30);
const find = (body: string, sender = 'JX-SOMEBK-S') => findPayment({ sender, body, receivedAt });

const PAYMENTS: [name: string, body: string, amount: string, merchant: string][] = [
  [
    'bank transfer on several lines',
    'Sent Rs.455.00\nFrom HDFC Bank A/C *1234\nTo Daily Basket Stores In\nOn 02/01/27\nRef 700112345678\nNot You?\nCall 18000000000/SMS BLOCK UPI to 7300000000',
    '455.00',
    'Daily Basket Stores',
  ],
  [
    'credit card through UPI',
    'INR 2,245.00 spent at UPI/SPIN LAUNDRY on AU Bank Credit Card x1234 02-01-2027 01:02:17 PM. Not you? Call 180000000000 or SMS PBLOCK 1234 to 5600000',
    '2245.00',
    'Spin Laundry',
  ],
  [
    'shop credited after the debit',
    'ICICI Bank Acct XX123 debited for Rs 99.50 on 02-Jan-27; CITY TEA credited. UPI:700112345678. Call 18000000 for dispute.',
    '99.50',
    'City Tea',
  ],
  [
    'name between slashes',
    'Debited INR 165.00 from A/c X1234 on 02-JAN-2027\nUPI/DR/700112345678/GREEN FOODS/UTIB/91\nBal INR 90000.00',
    '165.00',
    'Green Foods',
  ],
  [
    'name on its own line',
    'Spent INR 174\nAxis Bank Card no. XX1234\n02-01-27 13:35:56 IST\nQuick Mart\nAvl Limit: INR 6652.78\nNot you? SMS BLOCK 1234 to 919900000000',
    '174.00',
    'Quick Mart',
  ],
  [
    'UPI address with a name in it',
    'Rs 150.00 debited via UPI on 02-01-2027 10:30:25 to VPA city.cabs123@okbank.Ref No 700112345678',
    '150.00',
    'City Cabs',
  ],
  ['no merchant', 'Rs.500 debited from A/c X1234 on 02Jan27. Avl Bal Rs.1000.', '500.00', ''],
];

for (const [name, body, amount, merchant] of PAYMENTS) {
  test(`finds a payment: ${name}`, () => {
    const payment = find(body);
    assert.equal(payment?.amount, amount);
    assert.equal(payment?.merchant, merchant);
    assert.equal(payment?.paidAt.getDate(), 2);
  });
}

const OTHERS: [name: string, body: string][] = [
  ['code', '123456 is the OTP for your transaction of INR 500.00 at QUICK MART. Do not share it.'],
  [
    'code for a debit',
    'OTP123456 to confirm Rs. 5000 debited from your a/c XX1234. Do not share it.',
  ],
  ['money received', 'Rs.900.00 credited to your A/c XX1234 on 02-01-27 by UPI from A FRIEND.'],
  ['refund', 'Refund of Rs.300.00 from QUICK MART has been credited to your card XX1234.'],
  [
    'failed payment',
    'Your payment of Rs.300.00 to QUICK MART has failed. Any money debited will return.',
  ],
  ['payment request', 'QUICK MART has requested Rs.300.00 through UPI. Approve it in your app.'],
  ['bill reminder', 'Your credit card bill of Rs.4,500.00 is due on 10-01-27. Pay now.'],
  ['coming debit', 'Rs.199.00 will be debited from A/c XX1234 on 05-01-27 for MOVIE STREAM.'],
  [
    'credit card bill paid',
    'Payment of Rs 4,500.00 received for your card ending 1234 on 02-01-27.',
  ],
  ['cash', 'Rs.2000 withdrawn from ATM at MAIN STREET on 02/01/27.'],
  ['offer', 'Get up to Rs.500 off when you have spent Rs.2000. T&C apply.'],
  ['chat', 'Dinner was great, see you at 8 tomorrow!'],
];

for (const [name, body] of OTHERS) {
  test(`leaves out: ${name}`, () => assert.equal(find(body), null));
}

test('leaves out people, and advertising', () => {
  const body = 'Rs.500.00 debited from A/c XX1234 to QUICK MART on 02-01-27';
  assert.ok(find(body));
  assert.equal(find(body, '+919900000000'), null);
  assert.equal(find(body, 'JX-SOMEBK-P'), null);
});

test('gives the bank reference, to spot two messages about one payment', () => {
  assert.equal(find(PAYMENTS[0][1])?.reference, '700112345678');
});

test('uses the day it arrived when the message has none', () => {
  assert.equal(find('Rs.20 debited from A/c X1234')?.paidAt.getTime(), receivedAt.getTime());
});

const payment = (id: string, minute: number, rest: Partial<FoundPayment> = {}): FoundPayment => ({
  ids: [id],
  amount: '250.00',
  merchant: '',
  reference: null,
  sender: 'JX-HDFCBK-S',
  body: `message ${id}`,
  paidAt: receivedAt,
  receivedAt: new Date(2027, 0, 2, 18, minute),
  ...rest,
});
const join = (...payments: FoundPayment[]) => joinSamePayments(payments).map(({ ids }) => ids);

test('joins two messages about one payment', () => {
  const other = { sender: 'VM-SOMEPY-S', merchant: 'Quick Mart' };
  assert.deepEqual(join(payment('b', 5, other), payment('a', 2)), [['a', 'b']]);
  assert.equal(
    joinSamePayments([payment('a', 2), payment('b', 5, other)])[0].merchant,
    'Quick Mart',
  );
  // The same message through two networks.
  assert.deepEqual(
    join(
      payment('a', 2, { body: 'same' }),
      payment('b', 2, { body: 'same', sender: 'VM-HDFCBK-S' }),
    ),
    [['a', 'b']],
  );
  const reference = '700112345678';
  assert.deepEqual(join(payment('a', 2, { reference }), payment('b', 50, { reference })), [
    ['a', 'b'],
  ]);
});

test('keeps different payments of one amount apart', () => {
  const apart = [['a'], ['b']];
  assert.deepEqual(join(payment('a', 2), payment('b', 5)), apart);
  assert.deepEqual(join(payment('a', 2), payment('b', 30, { sender: 'VM-SOMEPY-S' })), apart);
  assert.deepEqual(
    join(
      payment('a', 2, { reference: '700112345678' }),
      payment('b', 3, { reference: '700112345679' }),
    ),
    apart,
  );
  assert.deepEqual(
    join(
      payment('a', 2, { merchant: 'Quick Mart' }),
      payment('b', 3, { merchant: 'City Cabs', sender: 'VM-SOMEPY-S' }),
    ),
    apart,
  );
});

test('names the bank', () => {
  assert.equal(describeSender('JX-HDFCBK-S'), 'HDFC Bank');
  assert.equal(describeSender('VM-SBIUPI-T'), 'SBI');
  assert.equal(describeSender('AD-NEWBNK-S'), 'NEWBNK');
});

test('can not save, log or send messages', () => {
  const code = readFileSync(new URL('./bank-message.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(
    code,
    /^import|\bimport\(|\brequire\(|\bfetch\(|XMLHttpRequest|WebSocket|console\./m,
  );
});

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('only these files touch messages, and none of them sends or logs', () => {
  const files = [
    './bank-inbox.ts',
    '../providers/bank-messages-provider.tsx',
    '../../modules/bank-messages/android/src/main/java/expo/modules/bankmessages/BankMessagesModule.kt',
  ];
  for (const file of files) {
    assert.doesNotMatch(
      read(file),
      /console\.|\bLog\.|\bfetch\(|XMLHttpRequest|WebSocket|HttpURL|okhttp|supabase|powersync/i,
      file,
    );
  }
});

test('asks Android only to read messages', () => {
  const manifest = read('../../modules/bank-messages/android/src/main/AndroidManifest.xml');
  assert.deepEqual(manifest.match(/android\.permission\.\w+/g), ['android.permission.READ_SMS']);
});
