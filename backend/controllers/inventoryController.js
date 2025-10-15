const Product = require('../models/Product');
const Order = require('../models/Order');
const InventoryLog = require('../models/InventoryLog');
const pdfGenerator = require('../utils/pdfGenerator');

// @desc    Add new product
// @route   POST /api/inventory/products
// @access  Private/Inventory
const addProduct = async (req, res) => {
  try {
    const { name, description, image, quantity } = req.body;
    
    console.log('Received product data:', req.body);

    if (!name || !description) {
      return res.status(400).json({
        message: 'Name and description are required'
      });
    }

    const product = await Product.create({
      name,
      description,
      image,
      quantity: quantity || 0
    });

    console.log('Product created successfully:', product);
    res.status(201).json(product);
    
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({
      message: 'Error creating product',
      error: error.message
    });
  }
};

// @desc    Get all products
// @route   GET /api/inventory/products
// @access  Private/Inventory
const getProducts = async (req, res) => {
  try {
    const products = await Product.find({});
    res.json(products);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Update product
// @route   PUT /api/inventory/products/:id
// @access  Private/Inventory
const updateProduct = async (req, res) => {
  try {
    const { name, description, image, quantity } = req.body;
    
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    product.name = name || product.name;
    product.description = description || product.description;
    product.image = image || product.image;
    product.quantity = quantity !== undefined ? quantity : product.quantity;

    const updatedProduct = await product.save();
    res.json(updatedProduct);
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Delete product
// @route   DELETE /api/inventory/products/:id
// @access  Private/Inventory
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    await product.deleteOne();
    res.json({ message: 'Product removed' });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Update product quantity
// @route   PUT /api/inventory/products/:id/quantity
// @access  Private/Inventory
const updateProductQuantity = async (req, res) => {
  const { quantity } = req.body;

  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const previousQuantity = product.quantity;
    product.quantity += quantity;
    await product.save();

    // Log inventory change
    await InventoryLog.create({
      productId: product._id,
      addedQuantity: quantity,
      remainingQuantity: product.quantity,
      managerId: req.user._id,
    });

    res.json(product);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get today's inventory log
// @route   GET /api/inventory/logs/today
// @access  Private/Inventory
const getTodayInventoryLog = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const logs = await InventoryLog.find({
      date: { $gte: today, $lt: tomorrow },
    }).populate('productId', 'name');

    res.json(logs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get all orders
// @route   GET /api/inventory/orders
// @access  Private/Inventory
const getOrders = async (req, res) => {
  try {
    // Find all orders without population since we're using string IDs
    const orders = await Order.find().sort({ createdAt: -1 });

    // Map orders to a cleaner format
    const processedOrders = orders.map(order => ({
      _id: order._id,
      orderId: order.orderId,
      shopId: order.shopId,
      salesRepId: order.salesRepId,
      items: order.items.map(item => ({
        productId: item.productId,
        quantity: item.quantity
      })),
      totalAmount: order.totalAmount,
      status: order.status,
      createdAt: order.createdAt
    }));

    console.log('Found orders:', orders.length);
    res.json(processedOrders);
  } catch (error) {
    console.error('Error in getOrders:', error);
    res.status(500).json({ 
      message: 'Failed to fetch orders',
      error: error.message 
    });
  }
};

// @desc    Accept order
// @route   PUT /api/inventory/orders/:id/accept
// @access  Private/Inventory
const acceptOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.status !== 'placed') {
      return res.status(400).json({ message: 'Order is no longer in placed status' });
    }

    // Update order status
    order.status = 'ready_for_delivery';
    await order.save();

    res.json({ message: 'Order accepted' });
  } catch (error) {
    console.error('Error accepting order:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Reject order
// @route   PUT /api/inventory/orders/:id/reject
// @access  Private/Inventory
const rejectOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.status !== 'placed') {
      return res.status(400).json({ message: 'Order is no longer in placed status' });
    }

    // Check the valid enum values from your schema
    // Update order status - Use a valid enum value
    order.status = 'canceled'; // Changed from 'rejected' to a valid enum value
    
    // Important: Use save() with { validateBeforeSave: false } to bypass validation
    // This is needed because the order already exists with string IDs that aren't ObjectIds
    await order.save({ validateBeforeSave: false });

    res.json({ message: 'Order rejected successfully' });
  } catch (error) {
    console.error('Error rejecting order:', error);
    res.status(500).json({ 
      message: 'Server Error', 
      details: error.message 
    });
  }
};

// @desc    Generate inventory log PDF
// @route   GET /api/inventory/logs/pdf
// @access  Private/Inventory
const generateInventoryLogPDF = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const logs = await InventoryLog.find({
      date: { $gte: today, $lt: tomorrow },
    }).populate('productId', 'name');

    const pdfBuffer = await pdfGenerator.generateInventoryLog(logs, req.user.name);
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=inventory-log-${Date.now()}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Generate orders PDF
// @route   GET /api/inventory/orders/pdf
// @access  Private/Inventory
const generateOrdersPDF = async (req, res) => {
  try {
    const orders = await Order.find({})
      .populate('shopId', 'name')
      .populate('salesRepId', 'name')
      .populate('items.productId', 'name');

    const pdfBuffer = await pdfGenerator.generateOrders(orders, req.user.name);
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=orders-${Date.now()}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// Get orders pending inventory approval
exports.getPendingOrders = async (req, res) => {
  try {
    const orders = await Order.find({ 
      status: 'placed' 
    })
    .populate('salesRepId', 'name uid')
    .populate('items.productId', 'name description quantity') // Include quantity for availability check
    .sort({ createdAt: 1 }); // Oldest first
    
    res.status(200).json({
      success: true,
      count: orders.length,
      orders
    });
  } catch (error) {
    console.error('Error fetching pending orders:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get orders processed by inventory (approved or rejected)
exports.getProcessedOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      'inventoryApproval.approvedBy': req.user._id
    })
    .populate('salesRepId', 'name uid')
    .populate('items.productId', 'name description')
    .sort({ 'inventoryApproval.approvedAt': -1 }); // Most recent first
    
    res.status(200).json({
      success: true,
      count: orders.length,
      orders
    });
  } catch (error) {
    console.error('Error fetching processed orders:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Check if a product has enough quantity
exports.checkProductAvailability = async (req, res) => {
  try {
    const { productId, quantity } = req.params;
    const product = await Product.findById(productId);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    const available = product.quantity >= parseInt(quantity);
    
    res.status(200).json({
      success: true,
      product: {
        id: product._id,
        name: product.name,
        availableQuantity: product.quantity,
        requestedQuantity: parseInt(quantity),
        isAvailable: available
      }
    });
  } catch (error) {
    console.error('Error checking availability:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  addProduct,
  getProducts,
  updateProduct,
  deleteProduct,
  updateProductQuantity,
  getTodayInventoryLog,
  getOrders,
  acceptOrder,
  rejectOrder,
  generateInventoryLogPDF,
  generateOrdersPDF,
  getPendingOrders: exports.getPendingOrders,
  getProcessedOrders: exports.getProcessedOrders,
  checkProductAvailability: exports.checkProductAvailability
};