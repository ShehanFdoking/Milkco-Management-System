import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { farmerHistory, collectorHistory } from '../controllers/historyController.js';

const router = Router();

router.get('/farmer/:farmerId', auth(['farmer', 'collector']), farmerHistory);
router.get('/collector/:collectorId', auth(['collector']), collectorHistory);

export default router;
