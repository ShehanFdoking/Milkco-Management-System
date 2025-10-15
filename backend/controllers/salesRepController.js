const Order = require('../models/Order');
const Shop = require('../models/Shop');
const Leaderboard = require('../models/Leaderboard');
const Product = require('../models/Product');
const pdfGenerator = require('../utils/pdfGenerator');

// @desc    Create new order
// @route   POST /api/salesrep/orders
// @access  Private/SalesRep
const createOrder = async (req, res) => {
  const { shopId, items } = req.body;

  try {
    // Verify shop exists and belongs to this sales rep
    const shop = await Shop.findOne({ _id: shopId, salesRepId: req.user._id });
    if (!shop) {
      return res.status(404).json({ message: 'Shop not found or not authorized' });
    }

    // Calculate total amount
    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ message: `Product not found: ${item.productId}` });
      }
      
      const itemTotal = product.price * item.quantity;
      totalAmount += itemTotal;
      
      orderItems.push({
        productId: item.productId,
        quantity: item.quantity,
      });
    }

    // Create order
    const order = await Order.create({
      shopId,
      salesRepId: req.user._id,
      items: orderItems,
      totalAmount,
    });

    // Update leaderboard
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    let leaderboard = await Leaderboard.findOne({
      salesRepId: req.user._id,
      date: { $gte: today, $lt: tomorrow },
    });

    if (!leaderboard) {
      leaderboard = await Leaderboard.create({
        salesRepId: req.user._id,
        totalSales: totalAmount,
        date: today,
      });
    } else {
      leaderboard.totalSales += totalAmount;
      await leaderboard.save();
    }

    res.status(201).json(order);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get today's orders
// @route   GET /api/salesrep/orders/today
// @access  Private/SalesRep
const getTodayOrders = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const orders = await Order.find({
      salesRepId: req.user._id,
      createdAt: { $gte: today, $lt: tomorrow },
    }).populate('shopId', 'name');

    res.json(orders);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get order history
// @route   GET /api/salesrep/orders/history
// @access  Private/SalesRep
const getOrderHistory = async (req, res) => {
  try {
    const orders = await Order.find({ salesRepId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('shopId', 'name');

    res.json(orders);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get leaderboard
// @route   GET /api/salesrep/leaderboard
// @access  Private/SalesRep
const getLeaderboard = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const leaderboard = await Leaderboard.find({
      date: { $gte: today, $lt: tomorrow },
    })
      .sort({ totalSales: -1 })
      .populate('salesRepId', 'name');

    res.json(leaderboard);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Register new shop
// @route   POST /api/salesrep/shops
// @access  Private/SalesRep
const registerShop = async (req, res) => {
  const { name, address } = req.body;

  try {
    const shop = await Shop.create({
      name,
      address,
      salesRepId: req.user._id,
    });

    res.status(201).json(shop);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get shops
// @route   GET /api/salesrep/shops
// @access  Private/SalesRep
const getShops = async (req, res) => {
  try {
    const shops = await Shop.find({ salesRepId: req.user._id });
    res.json(shops);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Generate order history PDF
// @route   GET /api/salesrep/orders/pdf
// @access  Private/SalesRep
const generateOrderHistoryPDF = async (req, res) => {
  try {
    const orders = await Order.find({ salesRepId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('shopId', 'name');

    const pdfBuffer = await pdfGenerator.generateOrderHistory(orders, req.user.name);
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=order-history-${Date.now()}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = {
  createOrder,
  getTodayOrders,
  getOrderHistory,
  getLeaderboard,
  registerShop,
  getShops,
  generateOrderHistoryPDF,
};