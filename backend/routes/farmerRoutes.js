import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { registerFarmer, loginFarmer, createRequest, cancelRequest, myHistory } from '../controllers/farmerController.js';

const router = Router();

router.post('/register', registerFarmer);
router.post('/login', loginFarmer);

router.post('/request', auth(['farmer']), createRequest);
router.delete('/request/:requestId', auth(['farmer']), cancelRequest);
router.get('/me/history', auth(['farmer']), myHistory);

export default router;
