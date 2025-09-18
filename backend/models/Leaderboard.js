const mongoose = require('mongoose');

const leaderboardSchema = new mongoose.Schema({
  salesRepId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  totalSales: {
    type: Number,
    default: 0,
  },
  date: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Leaderboard', leaderboardSchema);