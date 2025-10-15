const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const inventoryLogController = require('../controllers/inventoryLogController');

// All routes require authentication
router.use(protect);

// Add a new inventory log
router.post('/', inventoryLogController.addLog);

// Get all inventory logs
router.get('/', inventoryLogController.getLogs);

// Delete an inventory log
router.delete('/:id', inventoryLogController.deleteLog);

module.exports = router;