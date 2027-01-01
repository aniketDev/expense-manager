/*
 * Finds the payment in a bank's SMS. Every bank words these differently and changes the wording
 * without notice, so the rules look for what they have in common instead of one layout per bank.
 * When unsure they leave a message out or the merchant empty: the user reviews every payment.
 *
 * Private by design: everything happens on the phone. This file imports nothing, so that it can't
 * save, log or send a message; a test checks that. Keep it that way.
 */

export type BankMessage = { sender: string; body: string; receivedAt: Date };

export type BankPayment = {
  /** In rupees with two decimals, as amounts are stored. */
  amount: string;
  /** Empty when the message doesn't say. */
  merchant: string;
  paidAt: Date;
  /** The bank's reference, the same in every message about one payment. */
  reference: string | null;
};

const AMOUNT = String.raw`(?:INR|Rs\.?|₹)\s*:?\s*(\d[\d,]*(?:\.\d{1,2})?|\.\d{1,2})`;

/** The advice at the end of a message: whom to call, how to block a card. */
const ADVICE =
  /\b(?:not (?:you|u)\b|if not (?:done|you|by)|(?:to )?dispute\b|(?:to )?block (?:a\/c|upi|your|card|\+)|to (?:block|manage|report|know|top-?up|view)\b|fraud\?|call \d|sms [a-z]+ )/i;

/** One-time codes, which often name an amount and a merchant as well. */
const CODE =
  /\b(?:otp|one[- ]?time (?:password|pin|code)|verification code|passcode|cvv)\b(?! block)/i;

/** Money that hasn't moved, came back, or isn't spending. */
const NOT_SPENT = [
  // Not yet, or never.
  /\b(?:will|shall|would|to|can|may) be (?:auto[- ]?)?(?:debited|deducted|charged|paid|processed)\b/i,
  /\b(?:has |have )?(?:requested|requesting)\b|\bcollect request\b|\bpayment request\b/i,
  /\b(?:declined|failed|unsuccessful|rejected|cancelled|not (?:been )?(?:processed|completed|successful)|could not be|couldn't be|insufficient)\b/i,
  /\bupcoming\b|\bscheduled (?:for|on)\b|\bstatement (?:is|has been|for|generated)\b|\bbill (?:is |has been )?generated\b/i,
  /\bconvert\b.*emi\b/i,
  // Came back, or came in.
  /\bpayment (?:of|for)\b.{0,80}\b(?:received|credited)\b/i,
  /\binterest\b.{0,40}\b(?:paid|credited)\b/i,
  /\bagainst your\b.{0,40}\bstatement\b/i,
  /\b(?:refund(?:ed)?|reversed|reversal|cashback (?:of|credited))\b/i,
  // Moved, but not spent: cash, and a credit card's bill, whose purchases have their own messages.
  /\b(?:withdrawn|withdrawal|withdrew|cash wdl|cashwdl|nfscash|atm wdl|atm-wdl|nwd)\b/i,
  /\bpayment (?:of|received|for)\b[^.]{0,80}\b(?:towards|received (?:on|for|towards)|for|on) (?:your )?[^.]{0,30}\bcredit card\b/i,
  /\b(?:towards|for) (?:your )?(?:[a-z]+ ){0,3}credit card (?:bill|payment|xx|x|\*|ending)/i,
  /\bto (?:your )?\w+ wallet\b/i,
  // Offers.
  /\b(?:pre-?approved|apply now|win |get (?:flat|upto|up to)|offer valid|t&c apply|eligible for)\b/i,
];

/** Money that usually hasn't moved yet, unless the message also says that it has. */
const USUALLY_NOT_SPENT =
  /\b(?:is|are|amount|total|min(?:imum)?|payment) (?:over)?due\b|\bdue (?:on|date|by|of)\b|\boverdue\b|\b(?:mandate|auto ?pay|standing instruction)\b.{0,60}\b(?:created|registered|set ?up|activated|revoked|cancelled|scheduled)\b/i;
const HAS_MOVED = /\b(?:debited (?:from|for|with|by|to)|been debited|spent|sent (?:rs|inr))\b/i;

const SPENT =
  /\b(?:spent|debited|debit(?=:| (?:with|of|by|for|card|alert|rs|inr|a\/c))|sent|paid|purchase|charged|deducted|withdrawn|transferred|used (?:for|at|on)|(?:txn|transaction|trxn) (?:of|for|at|on)|payment (?:of|successful|inr|rs)|booking of|ve [^\n]{3,40} (?:for|of) rs(?=.*\bcard ending)|dr\.?(?= (?:inr|rs|for|by|with|from))|dr(?=\.? )|autopaid|w\/d)\b/i;
const RECEIVED =
  /\b(?:credited|received|deposited|added to|cr\.?(?= (?:inr|rs|by|with|to))|has been credit)\b/i;

/** Before an amount that is what is left or allowed, not what was paid. */
const NOT_PAID_BEFORE =
  /(?:bal(?:ance)?|lmt|limit|avl|avbl|avail(?:able)?|outstanding|o\/s|due|clr)[\s.:;-]*(?:bal(?:ance)?|lmt|limit|amt|is|in|of|a\/c|\s|[.:;-])*$/i;

/** Where a name ends in running text. */
const END = String.raw`(?=\s+(?:on|via|ref|refno|rrn|upi|from|using|with|by|for|avl|avbl|bal|not you|if|is|thru|through|dated|dt|at|was|has|successful(?:ly)?|towards|and|your|in)\b|\s*[.,;:]+(?:\s|$)|\s*[.;]|\s*[(\n]|\s+-|\s*$)`;
const NAME = String.raw`([a-z0-9@][^\n;]{0,59}?)`;

/** Where banks put the name of who was paid, the clearest first. */
const MERCHANT = [
  // UPI/DR/123456789012/NAME/… and UPI/P2M/123456789012/NAME
  /\bUPI[/-](?:(?:DR|P2[AMP]|CR)[/-])?[A-Z]?\d{6,}[/-](?:(?:DR|P2[AMP])[/-])?([^/\n;]{2,60}?)(?=\s*(?:[/;\n]|\.\s|\.?$|\s-\s|\s+(?:Value|Bal|Avl|Ref|on)\b))/i,
  new RegExp(String.raw`\bUPI/(?!DR|CR|P2|\d)${NAME}${END}`, 'i'),
  // Info:UPI/…/NAME, InfoACH*NAME
  /\bInfo:?\s*(?:UPI\/\w+\/\d+\/|[A-Z]{2,5}\*)([^.*\n]{2,60}?)(?=\s+on \d|\.|\*|\n|$)/i,
  // A line of its own after the one with the time, or @UPI_NAME, or "on NAME" before the time
  /\d{2}:\d{2}:\d{2}(?: IST)?\n([^\n]{2,60})\n/i,
  /@UPI_([^\n]{2,60}?)\s+\d{2}-\d{2}-\d{4}/i,
  /\bon\s+([a-z][^\n]{1,59}?)\s+\d{2}-\d{2}-\d{4} \d{2}:/i,
  /\bspent\b.*\bon \d{1,2}-[a-z]{3}-\d{2,4} (?:on|at) ([^.\n]{2,60})/i,
  // VPA name@bank (NAME)
  /\b[\w.-]+@[a-z]+\s*\(([^)\n]{2,60})\)/i,
  /\b(?:to|at)\s+(?:vpa\s+)?([\w.-]+@[a-z]+)/i,
  // …; NAME credited
  /[;&,]\s*([a-z][^;\n]{1,59}?)\s+(?:has been |is |was )?credited\b/i,
  new RegExp(
    String.raw`\b(?:spent|purchase|txn|transaction|used|charged|payment|trxn)\b[^\n;]*?\bat[\s.]+${NAME}${END}`,
    'i',
  ),
  new RegExp(String.raw`(?:^|\n)\s*(?:to|at)[:\s]+${NAME}(?=\s*(?:\n|$)|\s+on\s+\d)`, 'i'),
  new RegExp(
    String.raw`\b(?:trf|transfer(?:red)?|sent|paid|debited|payment)\b[^;]*?\b(?:to|towards)[:\s]+(?:vpa\s+)?${NAME}${END}`,
    'i',
  ),
  new RegExp(String.raw`\b(?:towards|favouring)\s+${NAME}${END}`, 'i'),
  new RegExp(
    String.raw`\b(?:info|merchant|payee|remarks?)\s*[:-]\s*(?:upi[/-])?${NAME}${END}`,
    'i',
  ),
  new RegExp(String.raw`\bat[\s.]+${NAME}${END}`, 'i'),
  new RegExp(String.raw`\bpayment of\b.*?\bfor\s+${NAME}${END}`, 'i'),
  new RegExp(String.raw`\border \S+ on\s+${NAME}${END}`, 'i'),
  // spent on … Card … on 01-Jan-27 on|at NAME
  new RegExp(String.raw`\d{2,4}(?:\s+\d{2}:\d{2}(?::\d{2})?)?\s+(?:on|at)\s+${NAME}${END}`, 'i'),
];

/** What the patterns above can catch that isn't a name. */
const NOT_A_NAME =
  /^(?:(?:a\/?c|acct?|account|your|you|the|vpa|upi|neft|imps|rtgs|ach|card|ending|mobile|linked|any|other bank|ref|rrn|inr|rs|merchant site)\b|\d[\d\s:./-]*$|\d{1,2}[-/ ]?[a-z]{3}[-/ ]?\d{2}|\d{1,2}[-/]\d|[x*]+\d+)|\b(?:a\/c|acct|account|(?:credit|debit|bank) ?card|card \d+|atm)\b/i;

function findMerchant(body: string) {
  for (const pattern of MERCHANT) {
    for (const match of body.matchAll(new RegExp(pattern, 'gi'))) {
      const name = cleanName(match[1]);
      if (name) return name;
    }
  }
  return '';
}

function cleanName(raw: string) {
  let name = raw.replace(/^(?:upi|vpa|pos|ecom|m\/s\.?|mr\.?|mrs\.?|ms\.?)[\s/*:-]+/i, '').trim();
  // A UPI address may hold a name, but also codes and phone numbers: keep only its words.
  const address = /^([\w.-]+)@[\w.]+$/.exec(name)?.[1];
  if (address !== undefined) {
    if (/qr/i.test(address)) return '';
    name = address
      .split(/[._-]/)
      .map((word) => word.replace(/\d+$/, ''))
      .filter((word) => /^[a-z]{3,}$/i.test(word))
      .join(' ');
  }
  name = name
    .replace(/[_*]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^(?:avl )?bal(?:ance)?[\s:]+(?:rs|inr)[\s.]*[\d,.]+/i, '')
    .replace(/^[\s/.,:-]+|[\s/.,:&-]+$/g, '');
  // Cut off by the bank, as in "Daily Basket Stores In" for "India" or "Inc".
  name = name.replace(/\s+in$/i, '');
  if (name.length < 2 || !/[a-z]/i.test(name) || NOT_A_NAME.test(name)) return '';
  // Banks shout: "ECO WASH" reads better as "Eco Wash".
  if (name === name.toUpperCase() || name === name.toLowerCase()) {
    name = name
      .toLowerCase()
      .replace(/(^|[\s&/-])([a-z])/g, (_, before, letter) => before + letter.toUpperCase());
  }
  return name;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DAY = 24 * 60 * 60 * 1000;

/** The day in the message when it makes sense, as messages can arrive late; else when it arrived. */
function findDate(body: string, receivedAt: Date) {
  const match = /\b(\d{1,2})[-/. ]?(\d{1,2}|[a-z]{3})[-/., ]?\s?(\d{4}|\d{2})\b/gi;
  for (const [, day, monthText, yearText] of body.matchAll(match)) {
    const month = /\d/.test(monthText) ? +monthText - 1 : MONTHS.indexOf(monthText.toLowerCase());
    const year = yearText.length === 2 ? 2000 + +yearText : +yearText;
    const date = new Date(receivedAt);
    date.setFullYear(year, month, +day);
    const age = receivedAt.getTime() - date.getTime();
    if (month >= 0 && date.getMonth() === month && age >= 0 && age <= 7 * DAY) return date;
  }
  return receivedAt;
}

const REFERENCE =
  /\b(?:ref(?:erence)?|rrn|utr|upi|imps)(?:\s*(?:no|num|number|id))*[\s.:/#-]*(?:(?:DR|P2[AMP])[/-])?(\d{9,})/i;

/** The payment a message tells about, or null if it is about anything else. */
export function findPayment(message: BankMessage): BankPayment | null {
  const { sender, receivedAt } = message;
  // Banks send from a name, such as JX-HDFCBK-S. A phone number is a person, or someone pretending
  // to be a bank, and names ending in -P are advertising.
  if (/^\+?[\d\s-]+$/.test(sender) || /-P$/i.test(sender)) return null;

  // Some banks write in look-alike letters, which NFKC turns into plain ones.
  const text = message.body.normalize('NFKC');
  if (/\b\d{4,8} is\b.{0,30}\b(?:otp|code)\b|\botp(?: (?:is|for)\b|:|\s*\d{4})/i.test(text))
    return null;
  const advice = text.search(ADVICE);
  const body = advice > 0 ? text.slice(0, advice) : text;

  if (CODE.test(body) && !HAS_MOVED.test(body)) return null;
  if (USUALLY_NOT_SPENT.test(body) && !HAS_MOVED.test(body)) return null;
  if (NOT_SPENT.some((pattern) => pattern.test(body))) return null;

  const spentAt = body.search(SPENT);
  if (spentAt < 0) return null;
  // "Debited …; SHOP credited" is a payment, "credited to your account" first is not.
  const receivedFirst = body.search(RECEIVED);
  if (receivedFirst >= 0 && receivedFirst < spentAt) return null;

  // The amount nearest to the word that says it was spent.
  const [amount] = [...body.matchAll(new RegExp(AMOUNT, 'gi'))]
    .filter(({ index }) => !NOT_PAID_BEFORE.test(body.slice(Math.max(0, index - 30), index)))
    .map((match) => ({
      value: Number(match[1].replaceAll(',', '')),
      distance: Math.abs(match.index - spentAt),
    }))
    .filter(({ value }) => value > 0)
    .sort((a, b) => a.distance - b.distance);
  if (!amount) return null;

  return {
    amount: amount.value.toFixed(2),
    merchant: findMerchant(body),
    paidAt: findDate(body, receivedAt),
    reference: REFERENCE.exec(body)?.[1] ?? null,
  };
}

/** A message from the phone's inbox. */
export type InboxMessage = BankMessage & { id: string };

/** A payment to review, with the message it was found in. */
export type FoundPayment = BankPayment & {
  /** Every message about this payment, the earliest first. */
  ids: string[];
  sender: string;
  body: string;
  receivedAt: Date;
};

const MINUTE = 60 * 1000;
/** How far apart messages about one payment arrive, from two banks or from one. */
const SAME_PAYMENT = 10 * MINUTE;

/** "HDFCBK" in "JX-HDFCBK-S". The parts around it only say which network carried the message. */
const senderCode = (sender: string) =>
  sender
    .replace(/^[a-z]{2}-/i, '')
    .replace(/-[a-z]$/i, '')
    .toUpperCase();

/** Whether two messages are about one payment. When unsure they aren't, so that none is lost. */
function isSamePayment(a: FoundPayment, b: FoundPayment) {
  const apart = Math.abs(a.receivedAt.getTime() - b.receivedAt.getTime());
  if (a.amount !== b.amount) return false;
  if (a.reference && b.reference) return a.reference === b.reference && apart <= DAY;
  if (apart > SAME_PAYMENT) return false;
  if (a.body === b.body) return true;
  // Such as a bank and a payment app. One bank writing twice means two payments.
  return (
    senderCode(a.sender) !== senderCode(b.sender) &&
    (!a.merchant || !b.merchant || a.merchant.toLowerCase() === b.merchant.toLowerCase())
  );
}

/** Joins messages about one payment, and sorts the payments by when they arrived. */
export function joinSamePayments(payments: FoundPayment[]) {
  const joined: FoundPayment[] = [];
  for (const payment of [...payments].sort((a, b) => +a.receivedAt - +b.receivedAt)) {
    const at = joined.findIndex((other) => isSamePayment(other, payment));
    if (at < 0) {
      joined.push(payment);
      continue;
    }
    const first = joined[at];
    // The message that names the merchant says more.
    const best = !first.merchant && payment.merchant ? payment : first;
    joined[at] = {
      ...best,
      ids: [...first.ids, ...payment.ids],
      receivedAt: first.receivedAt,
      reference: first.reference ?? payment.reference,
    };
  }
  return joined;
}

const BANKS: [code: RegExp, name: string][] = [
  [/^HDFC/, 'HDFC Bank'],
  [/^ICICI/, 'ICICI Bank'],
  [/^(?:SBI|CBSSBI|ATMSBI)/, 'SBI'],
  [/^AXIS/, 'Axis Bank'],
  [/^KOTAK/, 'Kotak Mahindra Bank'],
  [/^AUBANK|^AUSFB/, 'AU Bank'],
  [/^IDFC/, 'IDFC FIRST Bank'],
  [/^INDUS/, 'IndusInd Bank'],
  [/^YES(?:BNK|BANK)/, 'YES BANK'],
  [/^PNB/, 'Punjab National Bank'],
  [/^BOB/, 'Bank of Baroda'],
  [/^CANBNK/, 'Canara Bank'],
  [/^UNIONB/, 'Union Bank of India'],
  [/^BOI/, 'Bank of India'],
  [/^FED/, 'Federal Bank'],
  [/^RBL/, 'RBL Bank'],
  [/^IDBI/, 'IDBI Bank'],
  [/^CENTBK/, 'Central Bank of India'],
  [/^INDBNK/, 'Indian Bank'],
  [/^IOB/, 'Indian Overseas Bank'],
  [/^HSBC/, 'HSBC'],
  [/^SCB/, 'Standard Chartered'],
  [/^CITI/, 'Citibank'],
  [/^DBS/, 'DBS Bank'],
  [/^AMEX/, 'American Express'],
  [/^ONECRD/, 'OneCard'],
  [/^PAYTM|^PYTM/, 'Paytm'],
];

/** Who sent a message, such as "HDFC Bank", or the sender's code if it isn't a known one. */
export function describeSender(sender: string) {
  const code = senderCode(sender);
  return BANKS.find(([pattern]) => pattern.test(code))?.[1] ?? code;
}
