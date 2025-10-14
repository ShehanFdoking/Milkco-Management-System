const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middlewares/authMiddleware');
const {
  addProduct,
  getProducts,
  updateProductQuantity,
  getTodayInventoryLog,
  getOrders,
  acceptOrder,
  rejectOrder,
  generateInventoryLogPDF,
  generateOrdersPDF,
  updateProduct,
  deleteProduct,
  getPendingOrders,
  getProcessedOrders,
  checkProductAvailability
} = require('../controllers/inventoryController');

// All routes require authentication
router.use(protect);

// Public routes
router.post('/products', addProduct);
router.get('/products', getProducts);
router.put('/products/:id/quantity', updateProductQuantity);
router.put('/products/:id', updateProduct);
router.delete('/products/:id', deleteProduct);
// router.get('/logs/today', getTodLog);
// router.get('/logs/pdf', generaLogPDF);
router.get('/orders', getOrders);
router.put('/orders/:id/accept', acceptOrder);
router.put('/orders/:id/reject', rejectOrder);
router.get('/orders/pdf', generateOrdersPDF);

// Routes specifically for inventory staff
router.get('/pending-orders', authorize('inventory'), getPendingOrders);
router.get('/processed-orders', authorize('inventory'), getProcessedOrders);
router.get('/check-availability/:productId/:quantity', authorize('inventory'), checkProductAvailability);

module.exports = router;