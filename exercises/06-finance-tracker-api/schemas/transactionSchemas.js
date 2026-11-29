import { z } from 'zod';
import { TRANSACTION_TYPES } from '../constants/categories.js';

const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

const title = z.string({ error: 'Title is required' }).trim().min(1, 'Title is required').max(100);
const amount = z
  .number({ error: 'Amount must be a number' })
  .refine((n) => n !== 0, 'Amount cannot be 0')
  .refine((n) => Math.abs(n) <= 1_000_000_000, 'Amount is too large');
const type = z.enum(TRANSACTION_TYPES, { error: 'Type must be "income" or "expense"' });
const category = z.string({ error: 'Category is required' }).trim().min(1, 'Category is required');
const date = z.coerce.date({ error: 'Date is not valid (use YYYY-MM-DD)' });
const note = z.string().trim().max(500);

export const createTransactionSchema = z.object({
  title,
  amount,
  type,
  category,
  date: date.optional(), // defaults to now
  note: note.optional(),
});

export const updateTransactionSchema = z
  .object({
    title: title.optional(),
    amount: amount.optional(),
    type: type.optional(),
    category: category.optional(),
    date: date.optional(),
    note: note.optional(),
  })
  .refine((d) => Object.values(d).some((v) => v !== undefined), {
    message: 'Send at least one field to update',
  });

export const listTransactionsQuery = z.object({
  type: type.optional(),
  category: z.string().trim().optional(),
  month: z.string().regex(MONTH_REGEX, 'Month must be YYYY-MM').optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const monthlySummaryQuery = z.object({
  month: z.string().regex(MONTH_REGEX, 'Month must be YYYY-MM').optional(),
});
