const express = require('express');
const router = express.Router();
const {
  getAvailableOrders,
  takeOrder,
  getTodayDeliveries,
  completeDelivery,
  getDeliveryHistory,
  generateDeliveryHistoryPDF,
} = require('../controllers/deliveryController');
const { protect, delivery } = require('../middlewares/authMiddleware');

router.get('/orders', protect, delivery, getAvailableOrders);
router.put('/orders/:id/take', protect, delivery, takeOrder);
router.get('/today', protect, delivery, getTodayDeliveries);
router.put('/deliveries/:id/complete', protect, delivery, completeDelivery);
router.get('/history', protect, delivery, getDeliveryHistory);
router.get('/history/pdf', protect, delivery, generateDeliveryHistoryPDF);

module.exports = router;