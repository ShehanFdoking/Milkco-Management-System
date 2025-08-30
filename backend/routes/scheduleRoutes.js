import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { getTodaySchedule, setLanesOrder } from '../controllers/scheduleController.js';

const router = Router();

router.get('/today', auth(['collector']), getTodaySchedule);
router.post('/lanes-order', auth(['collector']), setLanesOrder);

export default router;
