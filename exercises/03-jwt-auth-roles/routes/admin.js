import express from 'express';
import { getDashboard } from '../controllers/adminController.js';
import { protect } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';

const router = express.Router();

// Every route in this file: must be logged in (protect) AND be an admin (authorize)
router.use(protect, authorize('admin'));

router.get('/dashboard', getDashboard);

export default router;
