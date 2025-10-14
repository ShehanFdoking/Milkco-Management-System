const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");
const sendEmail = require("../utils/sendEmail");

// Create new order by sales rep
exports.createOrder = async (req, res) => {
  try {
    const { shopId, items, totalAmount } = req.body;
    
    // Get salesRepId from authenticated user
    const salesRepId = req.user._id;
    
    // Validate product IDs and quantities
    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ 
          success: false, 
          message: `Product with ID ${item.productId} not found` 
        });
      }
      
      // Make sure price is provided
      if (!item.price && item.price !== 0) {
        return res.status(400).json({
          success: false,
          message: `Price is required for product ${item.productId}`
        });
      }
    }

    const order = new Order({
      shopId,
      salesRepId,
      items,  // Items now include price
      totalAmount,
      status: "placed",
    });

    const savedOrder = await order.save();
    
    // Notify inventory team about new order
    const inventoryUsers = await User.find({ role: 'inventory', isActive: true });
    if (inventoryUsers.length > 0) {
      const emails = inventoryUsers.map(user => user.email);
      await sendEmail({
        to: emails,
        subject: `New Order ${savedOrder.orderId} Requires Approval`,
        text: `A new order ${savedOrder.orderId} has been placed and requires inventory approval.`
      });
    }
    
    res.status(201).json({ 
      success: true, 
      order: savedOrder,
      message: "Order created successfully and pending inventory approval"
    });
  } catch (error) {
    console.error("Create order error:", error);
    res.status(400).json({ success: false, message: error.message });
  }
};

// Get all orders (with filters for different roles)
exports.getAllOrders = async (req, res) => {
  try {
    let query = {};
    const userRole = req.user.role;
    
    // Filter orders based on user role
    if (userRole === 'sales-rep') {
      // Sales reps see only their orders
      query.salesRepId = req.user._id;
    } else if (userRole === 'inventory') {
      // Inventory sees orders pending approval or approved by them
      query.$or = [
        { status: 'placed' },
        { 'inventoryApproval.approvedBy': req.user._id }
      ];
    } else if (userRole === 'delivery-staff') {
      // Delivery staff sees orders ready for pickup or assigned to them
      query.$or = [
        { status: 'ready_for_delivery' },
        { 'deliveryInfo.assignedTo': req.user._id }
      ];
    }
    // Admin sees all orders
    
    const orders = await Order.find(query)
      .populate('salesRepId', 'name uid')
      .populate('items.productId', 'name description')
      .populate('inventoryApproval.approvedBy', 'name uid')
      .populate('deliveryInfo.assignedTo', 'name uid')
      .sort({ createdAt: -1 });
      
    res.status(200).json({ success: true, orders });
  } catch (error) {
    console.error("Get orders error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Inventory approval/rejection
exports.processInventoryApproval = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { approved, note } = req.body;
    
    // Only inventory staff can approve/reject
    if (req.user.role !== 'inventory') {
      return res.status(403).json({ 
        success: false, 
        message: "Only inventory staff can approve or reject orders" 
      });
    }
    
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ 
        success: false, 
        message: "Order not found" 
      });
    }
    
    if (order.status !== 'placed') {
      return res.status(400).json({ 
        success: false, 
        message: `Order is in ${order.status} state and cannot be processed by inventory now` 
      });
    }
    
    // Check inventory and update product quantities if approved
    if (approved) {
      for (const item of order.items) {
        const product = await Product.findById(item.productId);
        
        if (!product) {
          return res.status(404).json({ 
            success: false, 
            message: `Product with ID ${item.productId} not found` 
          });
        }
        
        if (product.quantity < item.quantity) {
          return res.status(400).json({ 
            success: false, 
            message: `Not enough quantity for product ${product.name}. Available: ${product.quantity}, Requested: ${item.quantity}` 
          });
        }
        
        // Decrease inventory
        product.quantity -= item.quantity;
        await product.save();
      }
      
      // Update order status
      order.updateStatus('inventory_approved', req.user._id, note);
      order.inventoryApproval = {
        approvedBy: req.user._id,
        approvedAt: new Date(),
        note
      };
      order.status = 'ready_for_delivery';
      
      // Notify delivery staff about new order ready for pickup
      const deliveryStaff = await User.find({ role: 'delivery-staff', isActive: true });
      if (deliveryStaff.length > 0) {
        const emails = deliveryStaff.map(user => user.email);
        await sendEmail({
          to: emails,
          subject: `New Order ${order.orderId} Ready for Delivery`,
          text: `Order ${order.orderId} has been approved by inventory and is ready for delivery pickup.`
        });
      }
    } else {
      // Reject the order
      order.updateStatus('inventory_rejected', req.user._id, note);
      
      // Notify sales rep about rejection
      const salesRep = await User.findById(order.salesRepId);
      if (salesRep) {
        await sendEmail({
          to: salesRep.email,
          subject: `Order ${order.orderId} Rejected by Inventory`,
          text: `Your order ${order.orderId} was rejected by inventory. Reason: ${note || 'No reason provided'}`
        });
      }
    }
    
    await order.save();
    
    res.status(200).json({ 
      success: true, 
      message: approved ? "Order approved and ready for delivery" : "Order rejected",
      order
    });
  } catch (error) {
    console.error("Inventory approval error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delivery staff assignment (grab an order)
exports.assignDelivery = async (req, res) => {
  try {
    const { orderId } = req.params;
    
    // Only delivery staff can grab orders
    if (req.user.role !== 'delivery-staff') {
      return res.status(403).json({ 
        success: false, 
        message: "Only delivery staff can grab orders for delivery" 
      });
    }
    
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ 
        success: false, 
        message: "Order not found" 
      });
    }
    
    if (order.status !== 'ready_for_delivery') {
      return res.status(400).json({ 
        success: false, 
        message: `Order is in ${order.status} state and cannot be assigned for delivery` 
      });
    }
    
    // Fix for missing price field: Add price to items if missing
    order.items.forEach(item => {
      // If price is not set, calculate based on total order amount and quantity
      if (item.price === undefined) {
        // Calculate a default price - distribute total amount proportionally
        // This is a fallback for older orders
        const totalQuantity = order.items.reduce((sum, i) => sum + i.quantity, 0);
        const itemRatio = item.quantity / totalQuantity;
        item.price = (order.totalAmount * itemRatio) / item.quantity;
      }
    });
    
    // Assign to this delivery person
    order.updateStatus('assigned_to_delivery', req.user._id, `Assigned to ${req.user.name}`);
    order.deliveryInfo = {
      assignedTo: req.user._id,
      assignedAt: new Date()
    };
    
    // Use validateBeforeSave: false as a backup if the price calculation fails
    await order.save({ validateBeforeSave: true });
    
    // Notify sales rep that order is assigned for delivery
    const salesRep = await User.findById(order.salesRepId);
    if (salesRep) {
      await sendEmail({
        to: salesRep.email,
        subject: `Order ${order.orderId} Assigned for Delivery`,
        text: `Your order ${order.orderId} has been picked up by delivery staff and is on the way.`
      });
    }
    
    res.status(200).json({ 
      success: true, 
      message: "Order assigned for delivery successfully",
      order
    });
  } catch (error) {
    console.error("Assign delivery error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Mark order as delivered
exports.markDelivered = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { deliveryNotes } = req.body;
    
    // Only assigned delivery staff can mark as delivered
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ 
        success: false, 
        message: "Order not found" 
      });
    }
    
    if (order.status !== 'assigned_to_delivery') {
      return res.status(400).json({ 
        success: false, 
        message: `Order is in ${order.status} state and cannot be marked as delivered` 
      });
    }
    
    // Verify this is the assigned delivery person
    if (order.deliveryInfo.assignedTo.toString() !== req.user._id.toString()) {
      return res.status(403).json({ 
        success: false, 
        message: "You are not assigned to deliver this order" 
      });
    }
    
    // Fix for missing price field: Add price to items if missing
    order.items.forEach(item => {
      // If price is not set, calculate based on total order amount and quantity
      if (item.price === undefined) {
        // Set a default price based on total amount divided by quantity
        // This is a fallback for older orders
        item.price = order.totalAmount / item.quantity;
      }
    });
    
    // Mark as delivered
    order.updateStatus('delivered', req.user._id, deliveryNotes);
    order.deliveryInfo.deliveredAt = new Date();
    order.deliveryInfo.deliveryNotes = deliveryNotes;
    
    // Use validateBeforeSave: false as a backup option if the fix above doesn't work
    await order.save({ validateBeforeSave: true });
    
    // Notify sales rep and inventory that delivery is complete
    const salesRep = await User.findById(order.salesRepId);
    if (salesRep) {
      await sendEmail({
        to: salesRep.email,
        subject: `Order ${order.orderId} Delivered Successfully`,
        text: `Your order ${order.orderId} has been delivered successfully.`
      });
    }
    
    res.status(200).json({ 
      success: true, 
      message: "Order marked as delivered successfully",
      order
    });
  } catch (error) {
    console.error("Mark delivered error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get order by ID
exports.getOrderById = async (req, res) => {
  try {
    const { orderId } = req.params; // Change from req.params.id to req.params.orderId
    
    const order = await Order.findById(orderId)
      .populate('salesRepId', 'name uid')
      .populate('items.productId', 'name description')
      .populate('inventoryApproval.approvedBy', 'name uid')
      .populate('deliveryInfo.assignedTo', 'name uid')
      .populate('statusHistory.updatedBy', 'name uid');
      
    if (!order) {
      return res.status(404).json({ 
        success: false, 
        message: "Order not found" 
      });
    }
    
    res.status(200).json({ 
      success: true, 
      order 
    });
  } catch (error) {
    console.error("Get order error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update order (limited to certain fields based on role and status)
exports.updateOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const userRole = req.user.role;
    
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ 
        success: false, 
        message: "Order not found" 
      });
    }
    
    // Different update rules based on role and order status
    if (userRole === 'sales-rep') {
      // Sales rep can only update their own orders in 'placed' status
      if (order.salesRepId.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: "You can only update your own orders"
        });
      }
      
      if (order.status !== 'placed') {
        return res.status(400).json({
          success: false,
          message: "You can only update orders that are in 'placed' status"
        });
      }
      
      // Only allow updating specific fields
      const { shopId, items, totalAmount } = req.body;
      if (shopId) order.shopId = shopId;
      if (totalAmount) order.totalAmount = totalAmount;
      
      if (items) {
        // Validate new items
        for (const item of items) {
          const product = await Product.findById(item.productId);
          if (!product) {
            return res.status(404).json({ 
              success: false, 
              message: `Product with ID ${item.productId} not found` 
            });
          }
        }
        order.items = items;
      }
      
      order.updateStatus('placed', req.user._id, 'Order updated by sales rep');
    } else if (userRole === 'admin') {
      // Admin can update any order
      const allowedFields = ['shopId', 'items', 'totalAmount', 'status'];
      
      for (const field of allowedFields) {
        if (req.body[field]) {
          order[field] = req.body[field];
        }
      }
      
      if (req.body.status) {
        order.updateStatus(req.body.status, req.user._id, 'Status updated by admin');
      }
    } else {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to update this order"
      });
    }
    
    await order.save();
    
    res.status(200).json({ 
      success: true, 
      message: "Order updated successfully",
      order
    });
  } catch (error) {
    console.error("Update order error:", error);
    res.status(400).json({ success: false, message: error.message });
  }
};

// Cancel order
exports.cancelOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { cancellationReason } = req.body;
    const userRole = req.user.role;
    
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ 
        success: false, 
        message: "Order not found" 
      });
    }
    
    // Permissions check
    if (userRole === 'sales-rep' && order.salesRepId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only cancel your own orders"
      });
    }
    
    // Only allow cancellation for certain statuses
    const cancellableStatuses = ['placed', 'inventory_approved', 'ready_for_delivery'];
    if (!cancellableStatuses.includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Orders in '${order.status}' status cannot be cancelled`
      });
    }
    
    // Return products to inventory if already approved
    if (order.status === 'inventory_approved' || order.status === 'ready_for_delivery') {
      for (const item of order.items) {
        const product = await Product.findById(item.productId);
        if (product) {
          product.quantity += item.quantity;
          await product.save();
        }
      }
    }
    
    // Update status
    order.updateStatus('cancelled', req.user._id, cancellationReason || 'No reason provided');
    
    await order.save();
    
    // Notify relevant parties about cancellation
    const notifyUsers = [];
    if (userRole !== 'sales-rep') {
      const salesRep = await User.findById(order.salesRepId);
      if (salesRep) notifyUsers.push(salesRep);
    }
    
    if (userRole !== 'inventory' && order.inventoryApproval?.approvedBy) {
      const inventoryStaff = await User.findById(order.inventoryApproval.approvedBy);
      if (inventoryStaff) notifyUsers.push(inventoryStaff);
    }
    
    for (const user of notifyUsers) {
      await sendEmail({
        to: user.email,
        subject: `Order ${order.orderId} Cancelled`,
        text: `Order ${order.orderId} has been cancelled. Reason: ${cancellationReason || 'No reason provided'}`
      });
    }
    
    res.status(200).json({ 
      success: true, 
      message: "Order cancelled successfully",
      order
    });
  } catch (error) {
    console.error("Cancel order error:", error);
    res.status(400).json({ success: false, message: error.message });
  }
};

// Get all orders (no user filtering, for admin/reporting)
exports.getAllOrdersRaw = async (req, res) => {
  try {
    const orders = await Order.find({})
      .populate('salesRepId', 'name email')
      .populate('shopId', 'name')
      .populate('items.productId', 'name');
    res.status(200).json({ success: true, orders });
  } catch (error) {
    console.error("Get all orders (raw) error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete order
exports.deleteOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ 
        success: false, 
        message: "Order not found" 
      });
    }
    
    // Check if user has permission to delete this order
    if (req.user.role !== 'admin' && order.salesRepId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own orders"
      });
    }

    // Check if order is in a state that can be deleted
    const deletableStates = ['placed', 'inventory_rejected', 'cancelled'];
    if (!deletableStates.includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Orders in '${order.status}' status cannot be deleted. Only orders in ${deletableStates.join(', ')} status can be deleted.`
      });
    }
    
    // Actually delete the order
    await Order.findByIdAndDelete(orderId);
    
    res.status(200).json({
      success: true,
      message: "Order deleted successfully"
    });
    
  } catch (error) {
    console.error("Delete order error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get sales rep name by order ID
exports.getSalesRepNameByOrderId = async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId).populate('salesRepId', 'name');
    if (!order || !order.salesRepId) {
      return res.status(404).json({ success: false, message: "Order or Sales Rep not found" });
    }
    res.json({ success: true, salesRepName: order.salesRepId.name });
  } catch (error) {
    console.error("Error fetching sales rep name:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get shop name by order ID
exports.getShopNameByOrderId = async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId).populate('shopId', 'name');
    if (!order || !order.shopId) {
      return res.status(404).json({ success: false, message: "Order or Shop not found" });
    }
    res.json({ success: true, shopName: order.shopId.name });
  } catch (error) {
    console.error("Error fetching shop name:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createOrder: exports.createOrder,
  getAllOrders: exports.getAllOrders,
  getOrderById: exports.getOrderById,
  updateOrder: exports.updateOrder,
  processInventoryApproval: exports.processInventoryApproval,
  assignDelivery: exports.assignDelivery,
  markDelivered: exports.markDelivered,
  cancelOrder: exports.cancelOrder,
  getAllOrdersRaw: exports.getAllOrdersRaw,
  deleteOrder: exports.deleteOrder,
  getSalesRepNameByOrderId: exports.getSalesRepNameByOrderId,
  getShopNameByOrderId: exports.getShopNameByOrderId
};
