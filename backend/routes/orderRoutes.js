// filepath: c:\Users\eshan Aparna\Desktop\Milkco-Management-System\backend\routes\orderRoutes.js
const express = require('express');
const router = express.Router();
const {
  createOrder,
  getAllOrders,
  getAllOrdersRaw,
  getOrderById,
  updateOrder,
  deleteOrder,
  processInventoryApproval,
  assignDelivery,
  markDelivered,
  cancelOrder,
  getSalesRepNameByOrderId,
  getShopNameByOrderId
} = require('../controllers/orderController');
const { protect } = require('../middlewares/authMiddleware');

// Protected routes - require authentication
router.use(protect);

// New route for all orders (admin/reporting)
router.get('/all', getAllOrdersRaw);

// Routes with specific role checks in controller
router.route('/')
  .post(createOrder)  // Create order (sales rep)
  .get(getAllOrders); // Get orders (filtered by role)

router.route('/:orderId')
  .get(getOrderById)
  .put(updateOrder)
  .delete(deleteOrder);  // Ensure delete is also using the same parameter name

// Inventory specific routes
router.route('/:orderId/inventory-approval')
  .post(processInventoryApproval); // Approve/reject by inventory

// Delivery specific routes
router.route('/:orderId/assign-delivery')
  .post(assignDelivery); // Grab order by delivery staff

router.route('/:orderId/mark-delivered')
  .post(markDelivered); // Mark as delivered

// Cancellation route
router.route('/:orderId/cancel')
  .post(cancelOrder);

// New route to get sales rep name by order ID
router.get('/salesrep-name/:orderId', getSalesRepNameByOrderId);

// New route to get shop name by order ID
router.get('/shop-name/:orderId', getShopNameByOrderId);

module.exports = router;