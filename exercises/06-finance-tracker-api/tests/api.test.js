// End-to-end tests: real Express app + real MongoDB (a separate test database).
// Run with: npm test   (needs MongoDB running locally)
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';

// Test configuration must be set BEFORE the app (and dotenv) load
Object.assign(process.env, {
  NODE_ENV: 'test',
  MONGO_URI: process.env.TEST_MONGO_URI || 'mongodb://localhost:27017/financedb_test',
  JWT_SECRET: 'test-secret-that-is-definitely-longer-than-32-chars',
  RATE_LIMIT_MAX: '10000',
  AUTH_RATE_LIMIT_MAX: '10000',
  CLOUDINARY_CLOUD_NAME: '', // never hit the real Cloudinary from tests
  CLOUDINARY_API_KEY: '',
  CLOUDINARY_API_SECRET: '',
});

const { default: mongoose } = await import('mongoose');
const { default: app } = await import('../app.js');
const { default: User } = await import('../models/User.js');

let server;
let base;

const api = async (method, path, { body, token, form } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(base + path, {
    method,
    headers,
    body: form ?? (body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body)),
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, body: json, headers: res.headers };
};

const register = (name, email, password = 'password123') =>
  api('POST', '/auth/register', { body: { name, email, password } });

before(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await mongoose.connection.dropDatabase();
  await mongoose.connection.syncIndexes();
  server = app.listen(0);
  base = `http://localhost:${server.address().port}`;
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  server.close();
});

// Shared state between tests (they run in order)
const state = {};

describe('System & security', () => {
  it('GET /health reports ok', async () => {
    const r = await api('GET', '/health');
    assert.equal(r.status, 200);
    assert.equal(r.body.status, 'ok');
  });

  it('sets Helmet headers and hides X-Powered-By', async () => {
    const r = await api('GET', '/');
    assert.equal(r.headers.get('x-powered-by'), null);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(r.headers.get('content-security-policy'));
  });

  it('sends CORS and rate-limit headers', async () => {
    const r = await api('GET', '/');
    assert.equal(r.headers.get('access-control-allow-origin'), '*');
    assert.ok(r.headers.get('ratelimit-policy') || r.headers.get('ratelimit'));
  });

  it('serves Swagger UI and the OpenAPI spec', async () => {
    const ui = await api('GET', '/docs/');
    assert.equal(ui.status, 200);
    assert.match(ui.body, /swagger-ui/i);
    const spec = await api('GET', '/docs.json');
    assert.equal(spec.status, 200);
    for (const p of ['/auth/register', '/transactions', '/transactions/monthly-summary', '/upload/profile-picture', '/admin/overview']) {
      assert.ok(spec.body.paths[p], `spec documents ${p}`);
    }
    assert.ok(spec.body.components.securitySchemes.bearerAuth);
  });

  it('unknown route -> 404 JSON', async () => {
    const r = await api('GET', '/banana');
    assert.equal(r.status, 404);
    assert.deepEqual(r.body, { success: false, status: 404, message: 'Route GET /banana not found' });
  });

  it('malformed JSON -> 400', async () => {
    const r = await api('POST', '/auth/login', { body: '{bad json' });
    assert.equal(r.status, 400);
    assert.equal(r.body.message, 'Invalid JSON body');
  });

  it('body over 10kb -> 413', async () => {
    const r = await api('POST', '/auth/login', { body: { email: 'a@b.co', password: 'x'.repeat(20_000) } });
    assert.equal(r.status, 413);
  });
});

describe('Auth', () => {
  it('registers a user (role always "user", password never returned)', async () => {
    const r = await api('POST', '/auth/register', {
      body: { name: 'Ayaan', email: 'Ayaan@Example.com', password: 'password123', role: 'admin' },
    });
    assert.equal(r.status, 201);
    assert.ok(r.body.token);
    assert.equal(r.body.user.email, 'ayaan@example.com');
    assert.equal(r.body.user.role, 'user');
    assert.equal(r.body.user.password, undefined);
    state.ayaan = r.body.token;
  });

  it('stores the password as a bcrypt hash', async () => {
    const u = await User.findOne({ email: 'ayaan@example.com' }).select('+password');
    assert.match(u.password, /^\$2[aby]\$10\$/);
  });

  it('rejects a duplicate email (any case) -> 409', async () => {
    const r = await register('Copy', 'AYAAN@example.com');
    assert.equal(r.status, 409);
  });

  it('validates register input -> 400 with field errors', async () => {
    const r = await api('POST', '/auth/register', { body: { name: 'A', email: 'nope', password: '123' } });
    assert.equal(r.status, 400);
    const fields = r.body.errors.map((e) => e.field).sort();
    assert.deepEqual(fields, ['email', 'name', 'password']);
  });

  it('logs in with correct credentials', async () => {
    const r = await api('POST', '/auth/login', { body: { email: 'ayaan@example.com', password: 'password123' } });
    assert.equal(r.status, 200);
    assert.ok(r.body.token);
  });

  it('wrong password and unknown email give the same 401', async () => {
    const a = await api('POST', '/auth/login', { body: { email: 'ayaan@example.com', password: 'wrong-pass' } });
    const b = await api('POST', '/auth/login', { body: { email: 'ghost@example.com', password: 'password123' } });
    assert.equal(a.status, 401);
    assert.equal(b.status, 401);
    assert.equal(a.body.message, b.body.message);
  });

  it('GET /auth/profile works with a token', async () => {
    const r = await api('GET', '/auth/profile', { token: state.ayaan });
    assert.equal(r.status, 200);
    assert.equal(r.body.user.name, 'Ayaan');
  });

  it('GET /auth/profile without / with a bad token -> 401', async () => {
    assert.equal((await api('GET', '/auth/profile')).status, 401);
    assert.equal((await api('GET', '/auth/profile', { token: 'abc.def.ghi' })).status, 401);
  });
});

describe('Categories', () => {
  it('lists predefined categories by type', async () => {
    const r = await api('GET', '/categories', { token: state.ayaan });
    assert.equal(r.status, 200);
    assert.ok(r.body.data.expense.some((c) => c.name === 'Food'));
    assert.ok(r.body.data.income.some((c) => c.name === 'Salary'));
  });

  it('creates a custom category', async () => {
    const r = await api('POST', '/categories', { token: state.ayaan, body: { name: 'Coffee', type: 'expense' } });
    assert.equal(r.status, 201);
    state.coffeeId = r.body.data._id;
  });

  it('rejects duplicates of custom (any case) and predefined categories -> 409', async () => {
    const a = await api('POST', '/categories', { token: state.ayaan, body: { name: 'coffee', type: 'expense' } });
    const b = await api('POST', '/categories', { token: state.ayaan, body: { name: 'food', type: 'expense' } });
    assert.equal(a.status, 409);
    assert.equal(b.status, 409);
  });

  it('custom category shows up in the list', async () => {
    const r = await api('GET', '/categories', { token: state.ayaan });
    assert.ok(r.body.data.expense.some((c) => c.name === 'Coffee' && c.custom));
  });
});

describe('Transactions', () => {
  it('creates the example expense: amount stays -50', async () => {
    const r = await api('POST', '/transactions', {
      token: state.ayaan,
      body: { title: 'Groceries', amount: -50, type: 'expense', category: 'Food', date: '2025-05-27' },
    });
    assert.equal(r.status, 201);
    assert.equal(r.body.data.amount, -50);
    assert.equal(r.body.data.category, 'Food');
    state.groceriesId = r.body.data._id;
  });

  it('positive expense amount is stored as negative; category case is normalised', async () => {
    const r = await api('POST', '/transactions', {
      token: state.ayaan,
      body: { title: 'Bus', amount: 2.5, type: 'expense', category: 'transport', date: '2025-05-10' },
    });
    assert.equal(r.status, 201);
    assert.equal(r.body.data.amount, -2.5);
    assert.equal(r.body.data.category, 'Transport');
  });

  it('income is stored positive, even if sent negative', async () => {
    const r = await api('POST', '/transactions', {
      token: state.ayaan,
      body: { title: 'May salary', amount: -2500, type: 'income', category: 'Salary', date: '2025-05-01' },
    });
    assert.equal(r.status, 201);
    assert.equal(r.body.data.amount, 2500);
  });

  it('accepts a custom category', async () => {
    const r = await api('POST', '/transactions', {
      token: state.ayaan,
      body: { title: 'Latte', amount: 4.25, type: 'expense', category: 'coffee', date: '2025-05-12' },
    });
    assert.equal(r.status, 201);
    assert.equal(r.body.data.category, 'Coffee');
  });

  it('adds a June expense (outside May)', async () => {
    const r = await api('POST', '/transactions', {
      token: state.ayaan,
      body: { title: 'Rent', amount: 800, type: 'expense', category: 'Housing', date: '2025-06-01' },
    });
    assert.equal(r.status, 201);
  });

  it('rejects an unknown category or a category of the wrong type -> 400', async () => {
    const a = await api('POST', '/transactions', {
      token: state.ayaan,
      body: { title: 'X', amount: 1, type: 'expense', category: 'Spaceships' },
    });
    const b = await api('POST', '/transactions', {
      token: state.ayaan,
      body: { title: 'X', amount: 1, type: 'income', category: 'Food' },
    });
    assert.equal(a.status, 400);
    assert.equal(b.status, 400);
  });

  it('validates the body -> 400 with field errors', async () => {
    const r = await api('POST', '/transactions', {
      token: state.ayaan,
      body: { title: '', amount: '50', type: 'gift', date: 'banana' },
    });
    assert.equal(r.status, 400);
    const fields = r.body.errors.map((e) => e.field).sort();
    assert.deepEqual(fields, ['amount', 'category', 'date', 'title', 'type']);
  });

  it('rejects amount 0', async () => {
    const r = await api('POST', '/transactions', {
      token: state.ayaan,
      body: { title: 'Zero', amount: 0, type: 'expense', category: 'Food' },
    });
    assert.equal(r.status, 400);
  });

  it('ignores a "user" field in the body (owner comes from the token)', async () => {
    const r = await api('POST', '/transactions', {
      token: state.ayaan,
      body: { title: 'Snack', amount: 3, type: 'expense', category: 'Food', date: '2025-05-20', user: '507f1f77bcf86cd799439011' },
    });
    const me = await api('GET', '/auth/profile', { token: state.ayaan });
    assert.equal(r.body.data.user, me.body.user._id);
  });

  it('lists my transactions newest first with pagination info', async () => {
    const r = await api('GET', '/transactions', { token: state.ayaan });
    assert.equal(r.status, 200);
    assert.equal(r.body.total, 6);
    assert.equal(r.body.data[0].title, 'Rent'); // 2025-06-01 is the newest
  });

  it('filters by month, type and category', async () => {
    const may = await api('GET', '/transactions?month=2025-05', { token: state.ayaan });
    assert.equal(may.body.total, 5);
    const income = await api('GET', '/transactions?type=income', { token: state.ayaan });
    assert.equal(income.body.total, 1);
    const food = await api('GET', '/transactions?category=food', { token: state.ayaan });
    assert.equal(food.body.total, 2);
  });

  it('paginates', async () => {
    const r = await api('GET', '/transactions?limit=2&page=2', { token: state.ayaan });
    assert.equal(r.body.count, 2);
    assert.equal(r.body.pages, 3);
  });

  it('rejects bad query params -> 400', async () => {
    const a = await api('GET', '/transactions?month=2025-13', { token: state.ayaan });
    const b = await api('GET', '/transactions?limit=1000', { token: state.ayaan });
    assert.equal(a.status, 400);
    assert.equal(b.status, 400);
  });

  it('monthly summary: totals per category for May 2025', async () => {
    const r = await api('GET', '/transactions/monthly-summary?month=2025-05', { token: state.ayaan });
    assert.equal(r.status, 200);
    const s = r.body.data;
    assert.equal(s.month, '2025-05');
    assert.equal(s.totalIncome, 2500);
    assert.equal(s.totalExpense, 59.75); // 50 + 2.5 + 4.25 + 3
    assert.equal(s.balance, 2440.25);
    assert.equal(s.transactionCount, 5);
    assert.deepEqual(s.expense[0], { category: 'Food', total: 53, count: 2 }); // biggest first
    assert.deepEqual(s.income, [{ category: 'Salary', total: 2500, count: 1 }]);
  });

  it('monthly summary defaults to the current month', async () => {
    const r = await api('GET', '/transactions/monthly-summary', { token: state.ayaan });
    assert.equal(r.status, 200);
    assert.equal(r.body.data.month, new Date().toISOString().slice(0, 7));
  });

  it('gets one transaction', async () => {
    const r = await api('GET', `/transactions/${state.groceriesId}`, { token: state.ayaan });
    assert.equal(r.status, 200);
    assert.equal(r.body.data.title, 'Groceries');
  });

  it('invalid id -> 400, unknown id -> 404', async () => {
    assert.equal((await api('GET', '/transactions/abc', { token: state.ayaan })).status, 400);
    assert.equal((await api('GET', '/transactions/507f1f77bcf86cd799439011', { token: state.ayaan })).status, 404);
  });

  it('updates only the fields sent', async () => {
    const r = await api('PUT', `/transactions/${state.groceriesId}`, { token: state.ayaan, body: { amount: 65 } });
    assert.equal(r.status, 200);
    assert.equal(r.body.data.amount, -65);
    assert.equal(r.body.data.title, 'Groceries');
  });

  it('changing type flips the sign and re-checks the category', async () => {
    const bad = await api('PUT', `/transactions/${state.groceriesId}`, { token: state.ayaan, body: { type: 'income' } });
    assert.equal(bad.status, 400); // "Food" is not an income category
    const ok = await api('PUT', `/transactions/${state.groceriesId}`, {
      token: state.ayaan,
      body: { type: 'income', category: 'Gift' },
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.amount, 65);
  });

  it('empty update -> 400', async () => {
    const r = await api('PUT', `/transactions/${state.groceriesId}`, { token: state.ayaan, body: {} });
    assert.equal(r.status, 400);
  });

  it('requires a token', async () => {
    assert.equal((await api('GET', '/transactions')).status, 401);
    assert.equal((await api('POST', '/transactions', { body: {} })).status, 401);
  });
});

describe('Ownership (another user)', () => {
  it("cannot see, edit or delete Ayaan's transactions", async () => {
    const r = await register('Ali', 'ali@example.com');
    state.ali = r.body.token;

    const list = await api('GET', '/transactions', { token: state.ali });
    assert.equal(list.body.total, 0);
    assert.equal((await api('GET', `/transactions/${state.groceriesId}`, { token: state.ali })).status, 404);
    assert.equal(
      (await api('PUT', `/transactions/${state.groceriesId}`, { token: state.ali, body: { amount: 1 } })).status,
      404
    );
    assert.equal((await api('DELETE', `/transactions/${state.groceriesId}`, { token: state.ali })).status, 404);
  });

  it("cannot use or delete Ayaan's custom category", async () => {
    const tx = await api('POST', '/transactions', {
      token: state.ali,
      body: { title: 'Latte', amount: 4, type: 'expense', category: 'Coffee' },
    });
    assert.equal(tx.status, 400);
    assert.equal((await api('DELETE', `/categories/${state.coffeeId}`, { token: state.ali })).status, 404);
  });

  it('monthly summary is per user', async () => {
    const r = await api('GET', '/transactions/monthly-summary?month=2025-05', { token: state.ali });
    assert.equal(r.body.data.transactionCount, 0);
  });
});

describe('Categories in use', () => {
  it('cannot delete a custom category while transactions use it -> 409', async () => {
    const r = await api('DELETE', `/categories/${state.coffeeId}`, { token: state.ayaan });
    assert.equal(r.status, 409);
  });
});

describe('Delete transaction', () => {
  it('deletes, then 404 on second delete', async () => {
    assert.equal((await api('DELETE', `/transactions/${state.groceriesId}`, { token: state.ayaan })).status, 200);
    assert.equal((await api('DELETE', `/transactions/${state.groceriesId}`, { token: state.ayaan })).status, 404);
  });
});

describe('Upload', () => {
  const png = () => {
    const form = new FormData();
    form.append('file', new Blob([Buffer.from('89504e470d0a1a0a', 'hex')], { type: 'image/png' }), 'me.png');
    return form;
  };

  it('requires a token -> 401', async () => {
    const r = await api('POST', '/upload/profile-picture', { form: png() });
    assert.equal(r.status, 401);
  });

  it('returns 503 when Cloudinary keys are not configured', async () => {
    const r = await api('POST', '/upload/profile-picture', { token: state.ayaan, form: png() });
    assert.equal(r.status, 503);
  });
});

describe('Admin', () => {
  it('regular user -> 403', async () => {
    const r = await api('GET', '/admin/overview', { token: state.ayaan });
    assert.equal(r.status, 403);
    assert.equal(r.body.message, 'Access denied: Requires one of [admin]');
  });

  it('admin gets app-wide stats', async () => {
    await User.updateOne({ email: 'ayaan@example.com' }, { role: 'admin' });
    const r = await api('GET', '/admin/overview', { token: state.ayaan });
    assert.equal(r.status, 200);
    assert.equal(r.body.data.users.total, 2);
    assert.equal(r.body.data.users.admins, 1);
    assert.equal(r.body.data.transactions.total, 5);
    assert.equal(r.body.data.topSpendingCategories[0].category, 'Housing');
  });

  it('no token -> 401', async () => {
    assert.equal((await api('GET', '/admin/overview')).status, 401);
  });
});
