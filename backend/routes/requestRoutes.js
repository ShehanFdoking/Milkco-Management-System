import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { listForCollectorDashboard } from '../controllers/requestController.js';

const router = Router();

router.get('/dashboard', auth(['collector']), listForCollectorDashboard);

export default router;
