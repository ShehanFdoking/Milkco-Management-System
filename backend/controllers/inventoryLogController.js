const InventoryLog = require('../models/InventoryLog');
const Product = require('../models/Product');

// Add a new inventory log
exports.addLog = async (req, res) => {
  try {
    const { productId, addedQuantity, remainingQuantity, managerId } = req.body;
    
    if (!productId || !addedQuantity || !managerId) {
      return res.status(400).json({ message: 'Product ID, added quantity, and manager ID are required.' });
    }
    
    // Find the product to update its quantity
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    
    // Update product quantity
    product.quantity += Number(addedQuantity);
    await product.save();
    
    // Create inventory log with actual remaining quantity from product
    const log = await InventoryLog.create({
      productId,
      addedQuantity,
      remainingQuantity: product.quantity, // Use actual product quantity
      managerId,
    });
    
    res.status(201).json({
      success: true,
      log,
      product: {
        name: product.name,
        newQuantity: product.quantity
      }
    });
  } catch (error) {
    console.error('Error adding inventory log:', error);
    res.status(500).json({ message: 'Failed to add inventory log', error: error.message });
  }
};

// Get all inventory logs
exports.getLogs = async (req, res) => {
  try {
    const logs = await InventoryLog.find()
      .populate('productId', 'name')
      .populate('managerId', 'name email')
      .sort({ date: -1 });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch inventory logs', error: error.message });
  }
};

// Delete an inventory log
exports.deleteLog = async (req, res) => {
  try {
    const { id } = req.params;
    const log = await InventoryLog.findById(id);
    if (!log) {
      return res.status(404).json({ message: 'Log not found' });
    }
    
    // Find the related product and subtract the quantity
    const product = await Product.findById(log.productId);
    if (product) {
      product.quantity -= log.addedQuantity;
      // Ensure quantity doesn't go negative
      product.quantity = Math.max(0, product.quantity);
      await product.save();
    }
    
    await log.deleteOne();
    res.json({ 
      message: 'Log deleted', 
      productUpdated: !!product,
      currentQuantity: product ? product.quantity : 'unknown' 
    });
  } catch (error) {
    console.error('Error deleting inventory log:', error);
    res.status(500).json({ message: 'Failed to delete inventory log', error: error.message });
  }
};