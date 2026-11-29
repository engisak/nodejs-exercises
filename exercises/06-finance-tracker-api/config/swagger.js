import path from 'node:path';
import swaggerJSDoc from 'swagger-jsdoc';
import { env } from './env.js';
import { DEFAULT_CATEGORIES } from '../constants/categories.js';

const servers = [
  ...(env.API_URL ? [{ url: env.API_URL, description: 'Production (Render)' }] : []),
  { url: `http://localhost:${env.PORT}`, description: 'Local development' },
];

const errorExample = (status, message) => ({
  type: 'object',
  properties: {
    success: { type: 'boolean', example: false },
    status: { type: 'integer', example: status },
    message: { type: 'string', example: message },
  },
});

export const swaggerSpec = swaggerJSDoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Personal Finance Tracker API',
      version: '1.0.0',
      description:
        'Track income and expenses, organise them into categories, see monthly summaries and upload a profile picture.\n\n' +
        '**How to try it:** `POST /auth/register` → copy the `token` → click **Authorize** 🔒 → paste the token.',
    },
    servers,
    tags: [
      { name: 'Auth', description: 'Register, login and profile' },
      { name: 'Transactions', description: 'Income & expenses of the logged-in user' },
      { name: 'Categories', description: 'Predefined and custom categories' },
      { name: 'Upload', description: 'Profile picture (Cloudinary)' },
      { name: 'Admin', description: 'Admin-only statistics' },
      { name: 'System', description: 'Health check' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            _id: { type: 'string', example: '665a1f2b9c1e4a0012345678' },
            name: { type: 'string', example: 'Ayaan' },
            email: { type: 'string', example: 'ayaan@example.com' },
            role: { type: 'string', enum: ['user', 'admin'], example: 'user' },
            profilePicture: { type: 'string', nullable: true, example: null },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        AuthResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
            user: { $ref: '#/components/schemas/User' },
          },
        },
        TransactionInput: {
          type: 'object',
          required: ['title', 'amount', 'type', 'category'],
          properties: {
            title: { type: 'string', example: 'Groceries' },
            amount: {
              type: 'number',
              example: -50,
              description: 'Any non-zero number. The sign is set from `type` (expense → negative, income → positive).',
            },
            type: { type: 'string', enum: ['income', 'expense'], example: 'expense' },
            category: {
              type: 'string',
              example: 'Food',
              description: `Predefined (expense: ${DEFAULT_CATEGORIES.expense.join(', ')} · income: ${DEFAULT_CATEGORIES.income.join(', ')}) or one of your custom categories. Case-insensitive.`,
            },
            date: { type: 'string', format: 'date', example: '2025-05-27', description: 'Defaults to now' },
            note: { type: 'string', example: 'Weekly shopping' },
          },
        },
        TransactionUpdate: {
          type: 'object',
          description: 'Send only the fields you want to change (at least one).',
          properties: {
            title: { type: 'string', example: 'Groceries (market)' },
            amount: { type: 'number', example: 65 },
            type: { type: 'string', enum: ['income', 'expense'] },
            category: { type: 'string', example: 'Food' },
            date: { type: 'string', format: 'date', example: '2025-05-28' },
            note: { type: 'string' },
          },
        },
        Transaction: {
          type: 'object',
          properties: {
            _id: { type: 'string', example: '665a2c7e9c1e4a0012345690' },
            user: { type: 'string', example: '665a1f2b9c1e4a0012345678' },
            title: { type: 'string', example: 'Groceries' },
            amount: { type: 'number', example: -50 },
            type: { type: 'string', enum: ['income', 'expense'], example: 'expense' },
            category: { type: 'string', example: 'Food' },
            date: { type: 'string', format: 'date-time', example: '2025-05-27T00:00:00.000Z' },
            note: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        CategoryTotal: {
          type: 'object',
          properties: {
            category: { type: 'string', example: 'Food' },
            total: { type: 'number', example: 230.5 },
            count: { type: 'integer', example: 6 },
          },
        },
        MonthlySummary: {
          type: 'object',
          properties: {
            month: { type: 'string', example: '2025-05' },
            totalIncome: { type: 'number', example: 2500 },
            totalExpense: { type: 'number', example: 1430.75 },
            balance: { type: 'number', example: 1069.25 },
            transactionCount: { type: 'integer', example: 18 },
            income: { type: 'array', items: { $ref: '#/components/schemas/CategoryTotal' } },
            expense: { type: 'array', items: { $ref: '#/components/schemas/CategoryTotal' } },
          },
        },
        Category: {
          type: 'object',
          properties: {
            _id: { type: 'string', description: 'Only for custom categories' },
            name: { type: 'string', example: 'Coffee' },
            type: { type: 'string', enum: ['income', 'expense'] },
            custom: { type: 'boolean', example: true },
          },
        },
        Message: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string' },
          },
        },
        ValidationError: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            status: { type: 'integer', example: 400 },
            message: { type: 'string', example: 'Validation failed' },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string', example: 'amount' },
                  message: { type: 'string', example: 'Amount must be a number' },
                },
              },
            },
          },
        },
        Unauthorized: errorExample(401, 'No token provided'),
        Forbidden: errorExample(403, 'Access denied: Requires one of [admin]'),
        NotFound: errorExample(404, 'Transaction not found'),
        Conflict: errorExample(409, 'Email already in use'),
        TooManyRequests: errorExample(429, 'Too many requests. Please try again later.'),
      },
      responses: {
        Unauthorized: {
          description: 'Missing, invalid or expired token',
          content: { 'application/json': { schema: { $ref: '#/components/schemas/Unauthorized' } } },
        },
        ValidationError: {
          description: 'Request data is not valid',
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ValidationError' } } },
        },
        NotFound: {
          description: 'Not found (or it belongs to another user)',
          content: { 'application/json': { schema: { $ref: '#/components/schemas/NotFound' } } },
        },
      },
      parameters: {
        IdParam: {
          in: 'path',
          name: 'id',
          required: true,
          description: 'MongoDB ObjectId',
          schema: { type: 'string', example: '665a2c7e9c1e4a0012345690' },
        },
      },
    },
  },
  // Absolute paths so it works whatever the working directory is (Render, tests).
  // Globs need forward slashes, also on Windows.
  apis: [
    path.join(import.meta.dirname, '..', 'routes', '*.js'),
    path.join(import.meta.dirname, '..', 'app.js'),
  ].map((p) => p.replaceAll('\\', '/')),
});
