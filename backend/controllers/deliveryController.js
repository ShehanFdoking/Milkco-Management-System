const Order = require('../models/Order');
const Delivery = require('../models/Delivery');
const pdfGenerator = require('../utils/pdfGenerator');

// @desc    Get available orders
// @route   GET /api/delivery/orders
// @access  Private/Delivery
const getAvailableOrders = async (req, res) => {
  try {
    const orders = await Order.find({ status: 'accepted' })
      .populate('shopId', 'name address')
      .populate('items.productId', 'name');

    res.json(orders);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Take order for delivery
// @route   PUT /api/delivery/orders/:id/take
// @access  Private/Delivery
const takeOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.status !== 'accepted') {
      return res.status(400).json({ message: 'Order is not available for delivery' });
    }

    // Create delivery record
    const delivery = await Delivery.create({
      orderId: order._id,
      deliveryPersonId: req.user._id,
      shopId: order.shopId,
      amount: order.totalAmount,
    });

    // Update order status
    order.status = 'on-delivery';
    await order.save();

    res.json({ message: 'Order taken for delivery', delivery });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get today's deliveries
// @route   GET /api/delivery/today
// @access  Private/Delivery
const getTodayDeliveries = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const deliveries = await Delivery.find({
      deliveryPersonId: req.user._id,
      deliveryDate: { $gte: today, $lt: tomorrow },
    })
      .populate('orderId', 'items')
      .populate('shopId', 'name address');

    res.json(deliveries);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Complete delivery
// @route   PUT /api/delivery/deliveries/:id/complete
// @access  Private/Delivery
const completeDelivery = async (req, res) => {
  try {
    const delivery = await Delivery.findById(req.params.id);

    if (!delivery) {
      return res.status(404).json({ message: 'Delivery not found' });
    }

    if (delivery.deliveryPersonId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    if (delivery.status === 'completed') {
      return res.status(400).json({ message: 'Delivery already completed' });
    }

    // Update delivery status
    delivery.status = 'completed';
    await delivery.save();

    // Update order status
    const order = await Order.findById(delivery.orderId);
    if (order) {
      order.status = 'done';
      await order.save();
    }

    res.json({ message: 'Delivery completed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get delivery history
// @route   GET /api/delivery/history
// @access  Private/Delivery
const getDeliveryHistory = async (req, res) => {
  try {
    const deliveries = await Delivery.find({ deliveryPersonId: req.user._id })
      .sort({ deliveryDate: -1 })
      .populate('shopId', 'name');

    res.json(deliveries);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Generate delivery history PDF
// @route   GET /api/delivery/history/pdf
// @access  Private/Delivery
const generateDeliveryHistoryPDF = async (req, res) => {
  try {
    const deliveries = await Delivery.find({ deliveryPersonId: req.user._id })
      .sort({ deliveryDate: -1 })
      .populate('shopId', 'name');

    const pdfBuffer = await pdfGenerator.generateDeliveryHistory(deliveries, req.user.name);
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=delivery-history-${Date.now()}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = {
  getAvailableOrders,
  takeOrder,
  getTodayDeliveries,
  completeDelivery,
  getDeliveryHistory,
  generateDeliveryHistoryPDF,
};