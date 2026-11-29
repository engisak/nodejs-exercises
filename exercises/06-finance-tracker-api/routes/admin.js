import express from 'express';
import { getOverview } from '../controllers/adminController.js';
import { protect, authorize } from '../middlewares/auth.js';

const router = express.Router();

// Every admin route: logged in AND role admin
router.use(protect, authorize('admin'));

/**
 * @swagger
 * /admin/overview:
 *   get:
 *     summary: App-wide statistics (admin only)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Totals for users and transactions, top 5 spending categories
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     users:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: integer
 *                           example: 120
 *                         admins:
 *                           type: integer
 *                           example: 2
 *                         newLast30Days:
 *                           type: integer
 *                           example: 15
 *                     transactions:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: integer
 *                           example: 3400
 *                         totalIncome:
 *                           type: number
 *                           example: 250000
 *                         totalExpense:
 *                           type: number
 *                           example: 180000
 *                     topSpendingCategories:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/CategoryTotal'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: Not an admin
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Forbidden'
 */
router.get('/overview', getOverview);

export default router;
