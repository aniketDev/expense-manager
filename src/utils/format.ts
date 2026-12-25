/** Shows paise only when there are some, unless `decimals` is set. */
export function formatCurrency(amount: number, decimals?: number) {
  decimals ??= Number.isInteger(Math.round(amount * 100) / 100) ? 0 : 2;
  return `₹${amount.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}
