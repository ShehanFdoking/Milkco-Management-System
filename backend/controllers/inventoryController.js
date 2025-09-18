const Product = require('../models/Product');
const Order = require('../models/Order');
const InventoryLog = require('../models/InventoryLog');
const pdfGenerator = require('../utils/pdfGenerator');

// @desc    Add new product
// @route   POST /api/inventory/products
// @access  Private/Inventory
const addProduct = async (req, res) => {
  const { name, description, image } = req.body;

  try {
    const product = await Product.create({
      name,
      description,
      image,
    });

    res.status(201).json(product);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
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
    const orders = await Order.find({ status: 'placed' })
      .populate('shopId', 'name')
      .populate('salesRepId', 'name')
      .populate('items.productId', 'name quantity');

    res.json(orders);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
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

    // Check if all products have sufficient quantity
    for (const item of order.items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ message: `Product not found: ${item.productId}` });
      }
      
      if (product.quantity < item.quantity) {
        return res.status(400).json({ 
          message: `Insufficient quantity for product: ${product.name}. Available: ${product.quantity}, Required: ${item.quantity}` 
        });
      }
    }

    // Update product quantities
    for (const item of order.items) {
      const product = await Product.findById(item.productId);
      product.quantity -= item.quantity;
      await product.save();
    }

    // Update order status
    order.status = 'accepted';
    await order.save();

    res.json({ message: 'Order accepted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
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

module.exports = {
  addProduct,
  getProducts,
  updateProductQuantity,
  getTodayInventoryLog,
  getOrders,
  acceptOrder,
  generateInventoryLogPDF,
  generateOrdersPDF,
};