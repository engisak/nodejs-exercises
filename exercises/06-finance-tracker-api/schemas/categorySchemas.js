import { z } from 'zod';
import { TRANSACTION_TYPES } from '../constants/categories.js';

export const createCategorySchema = z.object({
  name: z.string({ error: 'Name is required' }).trim().min(1, 'Name is required').max(30),
  type: z.enum(TRANSACTION_TYPES, { error: 'Type must be "income" or "expense"' }),
});
