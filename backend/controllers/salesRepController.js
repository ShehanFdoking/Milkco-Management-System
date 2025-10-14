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
        orderCount: 1,
        date: today,
      });
    } else {
      leaderboard.totalSales += totalAmount;
      leaderboard.orderCount += 1;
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

const deleteOrder = async (req, res) => {
  const { id } = req.params;

  try {
    const order = await Order.findOneAndDelete({ _id: id, salesRepId: req.user._id });
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    res.json({ message: 'Order deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Update order
// @route   PUT /api/salesrep/orders/:id
// @access  Private/SalesRep
const updateOrder = async (req, res) => {
  const { id } = req.params;
  const { items } = req.body;

  try {
    // Find the order
    const order = await Order.findOne({ _id: id, salesRepId: req.user._id });
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Update order items and recalculate total amount
    order.items = items;
    order.totalAmount = items.reduce((total, item) => {
      return total + (item.price * item.quantity);
    }, 0);

    await order.save();

    res.json(order);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get leaderboard with time filter
// @route   GET /api/salesrep/leaderboard
// @access  Private/SalesRep
const getLeaderboard = async (req, res) => {
  try {
    const { period = 'today' } = req.query;
    let dateFilter = {};
    
    const now = new Date();
    
    switch (period) {
      case 'today':
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        dateFilter = { date: { $gte: today, $lt: tomorrow } };
        break;
      
      case 'week':
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        startOfWeek.setHours(0, 0, 0, 0);
        dateFilter = { date: { $gte: startOfWeek } };
        break;
        
      case 'month':
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        dateFilter = { date: { $gte: startOfMonth } };
        break;
        
      case 'all':
        // No date filter for all-time
        dateFilter = {};
        break;
        
      default:
        // Default to today if invalid period
        const defaultToday = new Date();
        defaultToday.setHours(0, 0, 0, 0);
        const defaultTomorrow = new Date(defaultToday);
        defaultTomorrow.setDate(defaultTomorrow.getDate() + 1);
        dateFilter = { date: { $gte: defaultToday, $lt: defaultTomorrow } };
    }

    // If querying for periods longer than a day, aggregate results by sales rep
    if (period !== 'today') {
      const leaderboard = await Leaderboard.aggregate([
        { $match: dateFilter },
        { 
          $group: { 
            _id: '$salesRepId', 
            totalSales: { $sum: '$totalSales' },
            orderCount: { $sum: '$orderCount' },
            date: { $first: '$date' }
          } 
        },
        { $sort: { totalSales: -1 } }
      ]);
      
      // Populate salesRepId info
      const populatedLeaderboard = await User.populate(leaderboard, {
        path: '_id',
        select: 'name email',
        model: 'User'
      });
      
      // Format to match expected response structure
      const formattedLeaderboard = populatedLeaderboard.map(item => ({
        _id: new mongoose.Types.ObjectId(),  // Generate a new ID for each aggregated entry
        salesRepId: item._id,
        totalSales: item.totalSales,
        orderCount: item.orderCount,
        date: item.date
      }));
      
      return res.json(formattedLeaderboard);
    } else {
      // For today, use the regular query
      const leaderboard = await Leaderboard.find(dateFilter)
        .sort({ totalSales: -1 })
        .populate('salesRepId', 'name email');
      
      return res.json(leaderboard);
    }
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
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

// @desc    Rebuild leaderboard from order history
// @route   POST /api/salesrep/leaderboard/rebuild
// @access  Private/Admin
const rebuildLeaderboard = async (req, res) => {
  try {
    // Only allow admins to rebuild the leaderboard
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to rebuild leaderboard' });
    }
    
    const { startDate, endDate } = req.body;
    
    // Clear existing leaderboard entries in the date range
    if (startDate && endDate) {
      await Leaderboard.deleteMany({
        date: { $gte: new Date(startDate), $lte: new Date(endDate) }
      });
    } else {
      // If no dates specified, clear all leaderboard entries
      await Leaderboard.deleteMany({});
    }

    // Get all orders, optionally filtered by date
    const orderFilter = {};
    if (startDate && endDate) {
      orderFilter.createdAt = { 
        $gte: new Date(startDate), 
        $lte: new Date(endDate) 
      };
    }

    const orders = await Order.find(orderFilter)
      .sort({ createdAt: 1 });
      
    // Process each order to rebuild the leaderboard
    const leaderboardEntries = {};
    
    for (const order of orders) {
      const salesRepId = order.salesRepId;
      const orderDate = new Date(order.createdAt);
      const dateKey = orderDate.toISOString().split('T')[0]; // YYYY-MM-DD
      
      // Initialize if this sales rep's date entry doesn't exist
      if (!leaderboardEntries[`${salesRepId}-${dateKey}`]) {
        leaderboardEntries[`${salesRepId}-${dateKey}`] = {
          salesRepId,
          totalSales: 0,
          orderCount: 0,
          date: new Date(dateKey)
        };
      }
      
      // Update the entry
      leaderboardEntries[`${salesRepId}-${dateKey}`].totalSales += order.totalAmount || 0;
      leaderboardEntries[`${salesRepId}-${dateKey}`].orderCount += 1;
    }
    
    // Save all leaderboard entries
    if (Object.keys(leaderboardEntries).length > 0) {
      await Leaderboard.insertMany(Object.values(leaderboardEntries));
    }
    
    res.json({ 
      message: 'Leaderboard rebuilt successfully', 
      entriesCreated: Object.keys(leaderboardEntries).length 
    });
  } catch (error) {
    console.error('Error rebuilding leaderboard:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = {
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
};