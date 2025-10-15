const Order = require('../models/Order');
const Delivery = require('../models/Delivery');
const pdfGenerator = require('../utils/pdfGenerator');

// Get orders available for delivery
const getAvailableOrders = async (req, res) => {
  try {
    const orders = await Order.find({ 
      status: 'ready_for_delivery' 
    })
    .populate('salesRepId', 'name uid')
    .populate('items.productId', 'name description')
    .populate('shopId', 'name') // <-- Make sure this line exists!
    .populate('inventoryApproval.approvedBy', 'name uid')
    .sort({ createdAt: 1 }); // Oldest first
    
    res.status(200).json({
      success: true,
      count: orders.length,
      orders
    });
  } catch (error) {
    console.error('Error fetching available orders:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get orders assigned to this delivery person
const getAssignedOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      status: 'assigned_to_delivery',
      'deliveryInfo.assignedTo': req.user._id
    })
    .populate('salesRepId', 'name uid')
    .populate('items.productId', 'name description')
    .populate('shopId', 'name') // <-- Make sure this line exists!
    .sort({ 'deliveryInfo.assignedAt': -1 }); // Newest assignments first
    
    res.status(200).json({
      success: true,
      count: orders.length,
      orders
    });
  } catch (error) {
    console.error('Error fetching assigned orders:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get delivery history for this delivery person
const getDeliveryHistory = async (req, res) => {
  try {
    const orders = await Order.find({
      status: 'delivered',
      'deliveryInfo.assignedTo': req.user._id
    })
    .populate('salesRepId', 'name uid')
    .populate('shopId', 'name') // <-- Make sure this line exists!
    .populate('items.productId', 'name description')
    .sort({ 'deliveryInfo.deliveredAt': -1 }); // Most recent deliveries first
    
    res.status(200).json({
      success: true,
      count: orders.length,
      orders
    });
  } catch (error) {
    console.error('Error fetching delivery history:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Generate delivery history PDF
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

// Export all controller functions
module.exports = {
  getAvailableOrders,
  getAssignedOrders,
  getDeliveryHistory,
  generateDeliveryHistoryPDF
};