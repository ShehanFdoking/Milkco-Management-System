const FarmerRequest = require('../models/FarmerRequest');
const Schedule = require('../models/Schedule');
const MilkHistory = require('../models/MilkHistory');
const notifications = require('../utils/notifications');
const pdfGenerator = require('../utils/pdfGenerator');

// @desc    Get pending requests
// @route   GET /api/collector/requests
// @access  Private/Collector
const getPendingRequests = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const requests = await FarmerRequest.find({
      date: { $gte: today, $lt: tomorrow },
      status: 'pending',
    }).populate('farmerId', 'name email');

    res.json(requests);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Accept a request
// @route   PUT /api/collector/requests/:id/accept
// @access  Private/Collector
const acceptRequest = async (req, res) => {
  try {
    const request = await FarmerRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'Request is no longer pending' });
    }

    request.status = 'accepted';
    await request.save();

    // Add to today's schedule
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    let schedule = await Schedule.findOne({
      collectorId: req.user._id,
      date: { $gte: today, $lt: tomorrow },
    });

    if (!schedule) {
      schedule = await Schedule.create({
        collectorId: req.user._id,
        date: today,
        requests: [],
      });
    }

    // Add request to schedule with default lane
    schedule.requests.push({
      requestId: request._id,
      lane: 'Lane 1', // Default lane
    });

    await schedule.save();

    // Notify farmer
    notifications.notifyFarmer(request.farmerId, 'request-accepted', request);

    res.json({ message: 'Request accepted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get today's schedule
// @route   GET /api/collector/schedule
// @access  Private/Collector
const getSchedule = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const schedule = await Schedule.findOne({
      collectorId: req.user._id,
      date: { $gte: today, $lt: tomorrow },
    }).populate('requests.requestId');

    if (!schedule) {
      return res.json({ requests: [] });
    }

    // Sort by lane
    schedule.requests.sort((a, b) => a.lane.localeCompare(b.lane));

    res.json(schedule);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Start ride
// @route   PUT /api/collector/schedule/start
// @access  Private/Collector
const startRide = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const schedule = await Schedule.findOne({
      collectorId: req.user._id,
      date: { $gte: today, $lt: tomorrow },
    });

    if (!schedule) {
      return res.status(404).json({ message: 'No schedule for today' });
    }

    schedule.rideStarted = true;
    await schedule.save();

    // Notify all farmers in the schedule
    for (const request of schedule.requests) {
      if (request.status !== 'cancelled') {
        notifications.notifyFarmer(
          request.requestId.farmerId,
          'ride-started',
          schedule
        );
      }
    }

    res.json({ message: 'Ride started' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Update lane progress
// @route   PUT /api/collector/schedule/lane/:laneId/complete
// @access  Private/Collector
const completeLane = async (req, res) => {
  try {
    const { laneId } = req.params;
    const { quantities } = req.body; // Array of { requestId, quantity }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const schedule = await Schedule.findOne({
      collectorId: req.user._id,
      date: { $gte: today, $lt: tomorrow },
    });

    if (!schedule) {
      return res.status(404).json({ message: 'No schedule for today' });
    }

    // Update quantities and mark lane as completed
    for (const item of quantities) {
      const scheduleRequest = schedule.requests.find(
        (r) => r.requestId.toString() === item.requestId
      );

      if (scheduleRequest && scheduleRequest.lane === laneId) {
        scheduleRequest.quantity = item.quantity;
        scheduleRequest.status = 'completed';

        // Create milk history record
        const request = await FarmerRequest.findById(item.requestId);
        if (request) {
          await MilkHistory.create({
            farmerId: request.farmerId,
            date: new Date(),
            quantity: item.quantity,
            price: item.quantity * 50, // Example price calculation
            collectorId: req.user._id,
          });

          // Notify farmer
          notifications.notifyFarmer(
            request.farmerId,
            'milk-collected',
            { quantity: item.quantity }
          );
        }
      }
    }

    await schedule.save();

    res.json({ message: 'Lane completed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Delete cancelled request from schedule
// @route   DELETE /api/collector/schedule/request/:id
// @access  Private/Collector
const deleteRequestFromSchedule = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const schedule = await Schedule.findOne({
      collectorId: req.user._id,
      date: { $gte: today, $lt: tomorrow },
    });

    if (!schedule) {
      return res.status(404).json({ message: 'No schedule for today' });
    }

    const requestIndex = schedule.requests.findIndex(
      (r) => r.requestId.toString() === req.params.id
    );

    if (requestIndex === -1) {
      return res.status(404).json({ message: 'Request not found in schedule' });
    }

    const request = schedule.requests[requestIndex];
    
    // Only delete if cancelled
    if (request.status !== 'cancelled') {
      return res.status(400).json({ message: 'Cannot delete non-cancelled request' });
    }

    schedule.requests.splice(requestIndex, 1);
    await schedule.save();

    res.json({ message: 'Request removed from schedule' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get collection history
// @route   GET /api/collector/history
// @access  Private/Collector
const getCollectionHistory = async (req, res) => {
  try {
    const history = await MilkHistory.find({ collectorId: req.user._id })
      .sort({ date: -1 })
      .populate('farmerId', 'name');

    res.json(history);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Generate collection history PDF
// @route   GET /api/collector/history/pdf
// @access  Private/Collector
const generateHistoryPDF = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const history = await MilkHistory.find({
      collectorId: req.user._id,
      date: { $gte: today, $lt: tomorrow },
    }).populate('farmerId', 'name');

    const pdfBuffer = await pdfGenerator.generateCollectionHistory(history, req.user.name);
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=collection-history-${Date.now()}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = {
  getPendingRequests,
  acceptRequest,
  getSchedule,
  startRide,
  completeLane,
  deleteRequestFromSchedule,
  getCollectionHistory,
  generateHistoryPDF,
};