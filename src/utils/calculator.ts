export const PLUS = '+';
export const MINUS = '−';

/** What the amount keypad's keys do. Digits, `00` and `.` type; `=` works out the sum. */
export type CalculatorKey = string;

const MAX_DIGITS = 10;
const MAX_LENGTH = 60;

const isOperator = (char: string | undefined) => char === PLUS || char === MINUS;

/** Splits "180+60−5" into its numbers and operators: 180, +, 60, −, 5. */
const tokens = (sum: string) => sum.match(/[\d.]+|[+−]/g) ?? [];

export const hasOperator = (sum: string) => sum.includes(PLUS) || sum.includes(MINUS);

/** The sum's result, or `null` if nothing is typed. Works in paise, so 0.1 + 0.2 is 0.3. */
export function calculate(sum: string) {
  if (!sum) return null;
  let paise = 0;
  let sign = 1;
  for (const token of tokens(sum)) {
    if (isOperator(token)) sign = token === PLUS ? 1 : -1;
    else paise += sign * Math.round(Number(token) * 100);
  }
  return paise / 100;
}

/** The sum after pressing `key`. Presses that would make no sense change nothing. */
export function pressKey(sum: string, key: CalculatorKey) {
  const last = sum.at(-1);
  const number = isOperator(last) ? '' : (tokens(sum).at(-1) ?? '');
  const beforeNumber = sum.slice(0, sum.length - number.length);

  if (key === 'back') return sum.slice(0, -1);
  if (key === '=') {
    const result = calculate(sum);
    // Nothing to work out, or nothing that could be saved.
    if (!hasOperator(sum) || result === null || result <= 0) return sum;
    return result.toFixed(Number.isInteger(result) ? 0 : 2);
  }
  if (sum.length >= MAX_LENGTH) return sum;
  if (isOperator(key)) {
    if (!sum) return sum;
    return (isOperator(last) || last === '.' ? sum.slice(0, -1) : sum) + key;
  }
  if (key === '.') return number.includes('.') ? sum : beforeNumber + (number || '0') + '.';

  const [whole, decimals] = number.split('.');
  if (decimals !== undefined) return beforeNumber + `${whole}.${(decimals + key).slice(0, 2)}`;
  // No leading zeros: "0" then "5" is 5.
  const next = (whole + key).replace(/^0+(?=\d)/, '');
  return next.length > MAX_DIGITS ? sum : beforeNumber + next;
}

/** Adds thousands separators to a number being typed, keeping an unfinished "99." as it is. */
function groupDigits(number: string) {
  const [whole, decimals] = number.split('.');
  const grouped = Number(whole).toLocaleString('en-IN');
  return decimals === undefined ? grouped : `${grouped}.${decimals}`;
}

/** A sum for display: "1,800 + 60". */
export const formatSum = (sum: string) =>
  tokens(sum)
    .map((token) => (isOperator(token) ? token : groupDigits(token)))
    .join(' ');
