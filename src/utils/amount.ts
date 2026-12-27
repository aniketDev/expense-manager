import { z } from 'zod';

/** Some keyboards type a comma as the decimal separator. */
export const parseAmount = (value: string) => Number(value.replace(',', '.'));

/** A money amount typed by the user. Columns are numeric(12,2): up to 10 digits before the point. */
export const amountSchema = z
  .string()
  .trim()
  // Taking away too much on the keypad.
  .refine((value) => !value.startsWith('-'), {
    message: 'The amount must be more than ₹0',
    abort: true,
  })
  .regex(/^\d{1,10}([.,]\d{0,2})?$/, 'Enter an amount, such as 250 or 99.50')
  .refine((value) => parseAmount(value) > 0, 'The amount must be more than ₹0');

/** An amount as the user would type it: 250, but 99.50. */
export const formatAmountInput = (amount: number) =>
  amount.toFixed(Number.isInteger(amount) ? 0 : 2);
