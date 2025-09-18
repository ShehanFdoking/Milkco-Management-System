const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema({
  collectorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  date: {
    type: Date,
    required: true,
  },
  requests: [{
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FarmerRequest',
    },
    status: {
      type: String,
      enum: ['scheduled', 'in-progress', 'completed', 'cancelled'],
      default: 'scheduled',
    },
    lane: {
      type: String,
      required: true,
    },
    quantity: {
      type: Number,
      default: 0,
    },
  }],
  rideStarted: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Schedule', scheduleSchema);