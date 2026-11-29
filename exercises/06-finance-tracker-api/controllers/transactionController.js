import Transaction from '../models/Transaction.js';
import { httpError } from '../utils/httpError.js';
import { resolveCategory } from '../utils/resolveCategory.js';
import { round2, monthRange, currentMonth } from '../utils/money.js';

// Every query includes { user: req.user._id }: users only ever see and change their own data.
const findOwned = async (req) => {
  const tx = await Transaction.findOne({ _id: req.params.id, user: req.user._id });
  // 404 (not 403) for other people's transactions: don't reveal that the id exists
  if (!tx) throw httpError(404, 'Transaction not found');
  return tx;
};

// POST /transactions
export const createTransaction = async (req, res) => {
  const { title, amount, type, category, date, note } = req.body;
  const tx = await Transaction.create({
    user: req.user._id, // owner always comes from the token, never from the body
    title,
    amount, // sign is normalised by the model (expense -> negative)
    type,
    category: await resolveCategory(req.user._id, type, category),
    date,
    note,
  });
  res.status(201).json({ success: true, data: tx });
};

// GET /transactions?type=&category=&month=YYYY-MM&page=&limit=
export const getTransactions = async (req, res) => {
  const { type, category, month, page, limit } = req.validatedQuery;

  const filter = { user: req.user._id };
  if (type) filter.type = type;
  if (category) filter.category = { $regex: `^${category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' };
  if (month) {
    const { start, end } = monthRange(month);
    filter.date = { $gte: start, $lt: end };
  }

  const [data, total] = await Promise.all([
    Transaction.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Transaction.countDocuments(filter),
  ]);

  res.json({ success: true, page, limit, total, pages: Math.ceil(total / limit), count: data.length, data });
};

// GET /transactions/monthly-summary?month=YYYY-MM  (defaults to the current month)
export const getMonthlySummary = async (req, res) => {
  const month = req.validatedQuery.month ?? currentMonth();
  const { start, end } = monthRange(month);

  const rows = await Transaction.aggregate([
    { $match: { user: req.user._id, date: { $gte: start, $lt: end } } },
    {
      $group: {
        _id: { type: '$type', category: '$category' },
        total: { $sum: { $abs: '$amount' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { total: -1 } },
  ]);

  const byType = { income: [], expense: [] };
  for (const row of rows) {
    byType[row._id.type].push({ category: row._id.category, total: round2(row.total), count: row.count });
  }

  const sum = (list) => round2(list.reduce((acc, r) => acc + r.total, 0));
  const totalIncome = sum(byType.income);
  const totalExpense = sum(byType.expense);

  res.json({
    success: true,
    data: {
      month,
      totalIncome,
      totalExpense,
      balance: round2(totalIncome - totalExpense),
      transactionCount: rows.reduce((acc, r) => acc + r.count, 0),
      income: byType.income,
      expense: byType.expense,
    },
  });
};

// GET /transactions/:id
export const getTransaction = async (req, res) => {
  res.json({ success: true, data: await findOwned(req) });
};

// PUT /transactions/:id  (any subset of fields)
export const updateTransaction = async (req, res) => {
  const tx = await findOwned(req);
  const updates = { ...req.body };

  // Changing the type or the category must still give a valid category for that type
  if (updates.type || updates.category) {
    updates.category = await resolveCategory(req.user._id, updates.type ?? tx.type, updates.category ?? tx.category);
  }

  Object.assign(tx, updates);
  await tx.save(); // runs schema validation + amount sign normalisation
  res.json({ success: true, data: tx });
};

// DELETE /transactions/:id
export const deleteTransaction = async (req, res) => {
  const tx = await findOwned(req);
  await tx.deleteOne();
  res.json({ success: true, message: 'Transaction deleted' });
};
