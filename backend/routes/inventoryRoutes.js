const express = require('express');
const router = express.Router();
const {
  addProduct,
  getProducts,
  updateProductQuantity,
  getTodayInventoryLog,
  getOrders,
  acceptOrder,
  generateInventoryLogPDF,
  generateOrdersPDF,
} = require('../controllers/inventoryController');
const { protect, inventory } = require('../middlewares/authMiddleware');

router.post('/products', protect, inventory, addProduct);
router.get('/products', protect, inventory, getProducts);
router.put('/products/:id/quantity', protect, inventory, updateProductQuantity);
router.get('/logs/today', protect, inventory, getTodayInventoryLog);
router.get('/logs/pdf', protect, inventory, generateInventoryLogPDF);
router.get('/orders', protect, inventory, getOrders);
router.put('/orders/:id/accept', protect, inventory, acceptOrder);
router.get('/orders/pdf', protect, inventory, generateOrdersPDF);

module.exports = router;