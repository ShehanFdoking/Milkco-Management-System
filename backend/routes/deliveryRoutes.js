const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middlewares/authMiddleware');
const {
  getAvailableOrders,
  getAssignedOrders,
  getDeliveryHistory,
} = require('../controllers/deliveryController');

// All routes require authentication
router.use(protect);

// Routes specifically for delivery staff
router.get('/available-orders', authorize('delivery-staff'), getAvailableOrders);
router.get('/assigned-orders', authorize('delivery-staff'), getAssignedOrders);
router.get('/history', authorize('delivery-staff'), getDeliveryHistory);

module.exports = router;