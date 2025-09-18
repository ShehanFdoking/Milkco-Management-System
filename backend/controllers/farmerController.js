const FarmerRequest = require('../models/FarmerRequest');
const MilkHistory = require('../models/MilkHistory');
const Schedule = require('../models/Schedule');
const notifications = require('../utils/notifications');

// @desc    Create milk collection request
// @route   POST /api/farmer/request
// @access  Private/Farmer
const createRequest = async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const cutoff = new Date(today);
    cutoff.setHours(8, 0, 0, 0);

    let requestDate = today;
    if (now > cutoff) {
      // After 8am, schedule for next day
      requestDate = new Date(today);
      requestDate.setDate(requestDate.getDate() + 1);
    }

    // Check if request already exists for today
    const existingRequest = await FarmerRequest.findOne({
      farmerId: req.user._id,
      date: requestDate,
    });

    if (existingRequest) {
      return res.status(400).json({ message: 'Request already exists for this date' });
    }

    const request = await FarmerRequest.create({
      farmerId: req.user._id,
      date: requestDate,
    });

    // Notify collectors
    notifications.notifyCollectors('new-request', request);

    res.status(201).json(request);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Cancel milk collection request
// @route   PUT /api/farmer/request/:id/cancel
// @access  Private/Farmer
const cancelRequest = async (req, res) => {
  try {
    const request = await FarmerRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (request.farmerId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    request.status = 'cancelled';
    await request.save();

    // If request is already in schedule, update schedule
    const schedule = await Schedule.findOne({
      'requests.requestId': request._id,
    });

    if (schedule) {
      const scheduleRequest = schedule.requests.find(
        (r) => r.requestId.toString() === request._id.toString()
      );
      
      if (scheduleRequest) {
        scheduleRequest.status = 'cancelled';
        await schedule.save();
      }
    }

    // Notify collectors
    notifications.notifyCollectors('request-cancelled', request);

    res.json({ message: 'Request cancelled' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get farmer's milk history
// @route   GET /api/farmer/history
// @access  Private/Farmer
const getMilkHistory = async (req, res) => {
  try {
    const history = await MilkHistory.find({ farmerId: req.user._id })
      .sort({ date: -1 })
      .populate('collectorId', 'name');

    res.json(history);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get request time remaining
// @route   GET /api/farmer/request-time
// @access  Private/Farmer
const getRequestTimeRemaining = async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const cutoff = new Date(today);
    cutoff.setHours(8, 0, 0, 0);

    let timeRemaining = 0;
    if (now < cutoff) {
      timeRemaining = cutoff - now;
    }

    res.json({ timeRemaining });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = {
  createRequest,
  cancelRequest,
  getMilkHistory,
  getRequestTimeRemaining,
};