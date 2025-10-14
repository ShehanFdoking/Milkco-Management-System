// const mongoose = require('mongoose');

// const orderSchema = new mongoose.Schema({
//   shopId: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'Shop',
//     required: true,
//   },
//   salesRepId: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User',
//     required: true,
//   },
//   items: [{
//     productId: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: 'Product',
//       required: true,
//     },
//     quantity: {
//       type: Number,
//       required: true,
//     },
//   }],
//   totalAmount: {
//     type: Number,
//     required: true,
//   },
//   status: {
//     type: String,
//     enum: ['placed', 'accepted', 'on-delivery', 'done'],
//     default: 'placed',
//   },
//   createdAt: {
//     type: Date,
//     default: Date.now,
//   },
// });

// module.exports = mongoose.model('Order', orderSchema);

const mongoose = require("mongoose");
const Counter = require("./Counter");

const orderSchema = new mongoose.Schema({
  orderId: {
    type: String,
    unique: true, // e.g. "ORD-1023"
  },
  shopId: {
    type: String,
    required: true,
    ref: 'Shop'
  },
  salesRepId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  items: [
    {
      productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true,
      },
      quantity: {
        type: Number,
        required: true,
      },
      price: {  // Add this new field
        type: Number,
        required: true
      }
    },
  ],
  totalAmount: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    enum: ["placed", "inventory_approved", "inventory_rejected", "ready_for_delivery", "assigned_to_delivery", "in_transit", "delivered", "cancelled","accepted","on-delivery","done"],
    default: "placed",
  },
  statusHistory: [
    {
      status: {
        type: String,
        required: true,
      },
      updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      updatedAt: {
        type: Date,
        default: Date.now,
      },
      note: String
    }
  ],
  inventoryApproval: {
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    approvedAt: Date,
    note: String
  },
  deliveryInfo: {
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    assignedAt: Date,
    deliveredAt: Date,
    deliveryNotes: String
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Pre-save hook to auto-generate orderId
orderSchema.pre("save", async function (next) {
  if (this.isNew) {
    try {
      const counter = await Counter.findOneAndUpdate(
        { key: "orderId" },
        { $inc: { seq: 1 } },
        { new: true, upsert: true }
      );

      this.orderId = `ORD-${counter.seq}`;
      
      // Add initial status to history
      this.statusHistory.push({
        status: this.status,
        updatedBy: this.salesRepId,
        note: "Order created"
      });
    } catch (err) {
      return next(err);
    }
  }
  next();
});

// Method to update status with history tracking
orderSchema.methods.updateStatus = function(status, userId, note = '') {
  this.status = status;
  this.statusHistory.push({
    status,
    updatedBy: userId,
    note,
    updatedAt: new Date()
  });
};

const Order = mongoose.model("Order", orderSchema);

module.exports = Order;
