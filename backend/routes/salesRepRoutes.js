const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middlewares/authMiddleware');
const {
  createOrder,
  getTodayOrders,
  getOrderHistory,
  updateOrder,
  deleteOrder,
  getLeaderboard,
  rebuildLeaderboard,
  registerShop,
  getShops,
  generateOrderHistoryPDF,
} = require('../controllers/salesRepController');

// Order routes
router.post('/orders', protect, authorize('sales-rep', 'admin'), createOrder);
router.get('/orders/today', protect, authorize('sales-rep', 'admin'), getTodayOrders);
router.get('/orders/history', protect, authorize('sales-rep', 'admin'), getOrderHistory);
router.put('/orders/:orderId', protect, authorize('sales-rep', 'admin'), updateOrder);
router.delete('/orders/:orderId', protect, authorize('sales-rep', 'admin'), deleteOrder);

// Leaderboard routes
router.get('/leaderboard', protect, authorize('sales-rep', 'admin'), getLeaderboard);
router.post('/leaderboard/rebuild', protect, authorize('admin'), rebuildLeaderboard);

// Shop routes
router.post('/shops', protect, authorize('sales-rep', 'admin'), registerShop);
router.get('/shops', protect, authorize('sales-rep', 'admin'), getShops);



module.exports = router;