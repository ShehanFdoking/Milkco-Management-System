const express = require('express');
const router = express.Router();
const {
  createOrder,
  getTodayOrders,
  getOrderHistory,
  getLeaderboard,
  registerShop,
  getShops,
  generateOrderHistoryPDF,
} = require('../controllers/salesRepController');
const { protect, salesRep } = require('../middlewares/authMiddleware');

router.post('/orders', protect, salesRep, createOrder);
router.get('/orders/today', protect, salesRep, getTodayOrders);
router.get('/orders/history', protect, salesRep, getOrderHistory);
router.get('/orders/pdf', protect, salesRep, generateOrderHistoryPDF);
router.get('/leaderboard', protect, salesRep, getLeaderboard);
router.post('/shops', protect, salesRep, registerShop);
router.get('/shops', protect, salesRep, getShops);

module.exports = router;