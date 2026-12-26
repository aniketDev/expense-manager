/**
 * Rupees, grouped the Indian way (₹12,34,567) whatever the phone's language. Shows paise only when
 * there are some, unless `decimals` is set.
 */
export function formatCurrency(amount: number, decimals?: number) {
  decimals ??= Number.isInteger(Math.round(amount * 100) / 100) ? 0 : 2;
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}
