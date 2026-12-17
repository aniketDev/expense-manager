export function formatCurrency(amount: number, decimals = 2) {
  return `₹${amount.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}
