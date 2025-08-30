import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import {
  registerCollector,
  loginCollector,
  acceptRequest,
  deleteFromSchedule,
  startRide,
  updateLaneProgress,
  recordCollectionForRequest,
  completeDayAndGenerateReport
} from '../controllers/collectorController.js';

const router = Router();

router.post('/register', registerCollector);
router.post('/login', loginCollector);

router.post('/accept', auth(['collector']), acceptRequest);
router.delete('/schedule/request/:requestId', auth(['collector']), deleteFromSchedule);
router.post('/ride/start', auth(['collector']), startRide);
router.post('/ride/lane-progress', auth(['collector']), updateLaneProgress);
router.post('/ride/request/:requestId/quantity', auth(['collector']), recordCollectionForRequest);
router.post('/ride/complete', auth(['collector']), completeDayAndGenerateReport);

export default router;
