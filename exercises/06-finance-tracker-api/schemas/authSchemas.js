import { z } from 'zod';

const email = z.email('Email is not valid').trim().toLowerCase();

// "role" is intentionally NOT accepted: users can't make themselves admin (see scripts/makeAdmin.js)
export const registerSchema = z.object({
  name: z.string({ error: 'Name is required' }).trim().min(2, 'Name must be at least 2 characters').max(50),
  email,
  password: z
    .string({ error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters'), // bcrypt ignores bytes after 72
});

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
});
