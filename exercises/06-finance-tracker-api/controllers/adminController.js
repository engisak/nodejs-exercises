import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import { round2 } from '../utils/money.js';

// GET /admin/overview  (admin only)
export const getOverview = async (req, res) => {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [totalUsers, admins, newUsersLast30Days, totals, topSpendingCategories] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'admin' }),
    User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
    Transaction.aggregate([{ $group: { _id: '$type', total: { $sum: { $abs: '$amount' } }, count: { $sum: 1 } } }]),
    Transaction.aggregate([
      { $match: { type: 'expense' } },
      { $group: { _id: '$category', total: { $sum: { $abs: '$amount' } }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
      { $limit: 5 },
      { $project: { _id: 0, category: '$_id', total: { $round: ['$total', 2] }, count: 1 } },
    ]),
  ]);

  const byType = Object.fromEntries(totals.map((t) => [t._id, t]));

  res.json({
    success: true,
    data: {
      users: { total: totalUsers, admins, newLast30Days: newUsersLast30Days },
      transactions: {
        total: (byType.income?.count ?? 0) + (byType.expense?.count ?? 0),
        totalIncome: round2(byType.income?.total ?? 0),
        totalExpense: round2(byType.expense?.total ?? 0),
      },
      topSpendingCategories,
    },
  });
};
