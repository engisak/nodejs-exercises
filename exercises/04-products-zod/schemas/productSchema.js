import { z } from 'zod';

// POST /products — full product
export const createProductSchema = z.object({
  name: z
    .string({ error: (issue) => (issue.input === undefined ? 'Name is required' : 'Name must be a string') })
    .trim()
    .min(1, 'Name cannot be empty'),
  price: z
    .number({ error: (issue) => (issue.input === undefined ? 'Price is required' : 'Price must be a number') })
    .nonnegative('Price cannot be negative'),
  inStock: z.boolean({ error: 'inStock must be true or false' }).default(true),
});

// PUT /products/:id — any subset of fields, but at least one
export const updateProductSchema = z
  .object({
    name: createProductSchema.shape.name.optional(),
    price: createProductSchema.shape.price.optional(),
    inStock: z.boolean({ error: 'inStock must be true or false' }).optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: 'Send at least one field: name, price, inStock',
  });
