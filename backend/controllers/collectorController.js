import Collector from '../models/Collector.js';
import Request from '../models/Request.js';
import Schedule from '../models/Schedule.js';
import History from '../models/History.js';
import { signToken } from '../middleware/auth.js';
import { forDateConsidering8AM } from '../utils/time.js';
import { notifyFarmerRideEvent, notifyDashboardUpdate } from '../utils/notifications.js';

const pricePerLiter = Number(process.env.PRICE_PER_LITER || 120);

// Register Collector
export const registerCollector = async (req, res) => {
  try {
    const collector = await Collector.create(req.body);
    const token = signToken(collector._id, 'collector');
    res.status(201).json({ token, collector });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// Login Collector
export const loginCollector = async (req, res) => {
  try {
    const { phone, password } = req.body;
    const collector = await Collector.findOne({ phone });
    if (!collector || !(await collector.comparePassword(password))) return res.status(401).json({ message: 'Invalid creds' });
    const token = signToken(collector._id, 'collector');
    res.json({ token, collector });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Accept Request
export const acceptRequest = async (req, res) => {
  try {
    const { requestId } = req.body;
    const request = await Request.findById(requestId);
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (request.collector.toString() !== req.user.id) return res.status(403).json({ message: 'Not your request' });

    request.status = 'ACCEPTED';
    request.acceptedAt = new Date();
    await request.save();

    const forDate = request.forDate || forDateConsidering8AM();
    let schedule = await Schedule.findOne({ collector: req.user.id, forDate });
    if (!schedule) schedule = await Schedule.create({ collector: req.user.id, forDate, status: 'PLANNED', lanesOrder: [] });

    if (!schedule.requests.find(r => r.toString() === request._id.toString())) {
      schedule.requests.push(request._id);
      if (!schedule.lanesOrder.includes(request.lane)) schedule.lanesOrder.push(request.lane);
      await schedule.save();
    }

    notifyDashboardUpdate(req.user.id);
    res.json({ message: 'Accepted', request, schedule });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Delete Request from Schedule
export const deleteFromSchedule = async (req, res) => {
  try {
    const { requestId } = req.params;
    const request = await Request.findById(requestId);
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (request.collector.toString() !== req.user.id) return res.status(403).json({ message: 'Not your request' });

    const schedule = await Schedule.findOne({ collector: req.user.id, forDate: request.forDate });
    if (schedule) {
      schedule.requests = schedule.requests.filter(r => r.toString() !== requestId);
      await schedule.save();
    }

    notifyDashboardUpdate(req.user.id);
    res.json({ message: 'Removed from schedule' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Start Ride
export const startRide = async (req, res) => {
  try {
    const forDate = forDateConsidering8AM();
    let schedule = await Schedule.findOne({ collector: req.user.id, forDate });
    if (!schedule) schedule = await Schedule.create({ collector: req.user.id, forDate, status: 'ONGOING', startTime: new Date() });
    schedule.status = 'ONGOING';
    schedule.startTime = new Date();
    await schedule.save();

    const requests = await Request.find({ _id: { $in: schedule.requests } }, 'farmer');
    for (const r of requests) notifyFarmerRideEvent(r.farmer.toString(), { type: 'RIDE_STARTED', at: new Date() });

    res.json({ message: 'Ride started', scheduleId: schedule._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Update Lane Progress
export const updateLaneProgress = async (req, res) => {
  try {
    const { lane } = req.body;
    const forDate = forDateConsidering8AM();
    const schedule = await Schedule.findOne({ collector: req.user.id, forDate });
    if (!schedule) return res.status(404).json({ message: 'No schedule' });

    schedule.laneProgress.push({ lane, completedAt: new Date() });
    await schedule.save();

    const laneRequests = await Request.find({ _id: { $in: schedule.requests }, lane }, 'farmer');
    for (const r of laneRequests) notifyFarmerRideEvent(r.farmer.toString(), { type: 'LANE_COMPLETED', lane, at: new Date() });

    res.json({ message: 'Lane updated', schedule });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Record Collection for Request
export const recordCollectionForRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { quantityLiters, paymentStatus } = req.body;
    const request = await Request.findById(requestId);
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (request.collector.toString() !== req.user.id) return res.status(403).json({ message: 'Not your request' });
    if (!['ACCEPTED', 'CANCELLED_AFTER_ACCEPT'].includes(request.status)) return res.status(400).json({ message: 'Invalid state' });

    const total = Math.round((quantityLiters * pricePerLiter) * 100) / 100;

    const history = await History.findOneAndUpdate(
      { request: request._id },
      { farmer: request.farmer, collector: request.collector, request: request._id, quantityLiters, pricePerLiter, total, paymentStatus: paymentStatus || 'UNPAID', collectedAt: new Date() },
      { new: true, upsert: true }
    ).populate('farmer', 'name');

    res.json({ message: 'Recorded', history });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Complete Day and Generate Report
export const completeDayAndGenerateReport = async (req, res) => {
  try {
    const forDate = forDateConsidering8AM();
    const schedule = await Schedule.findOne({ collector: req.user.id, forDate }).populate({ path: 'requests', select: 'farmer status' });
    if (!schedule) return res.status(404).json({ message: 'No schedule' });

    schedule.status = 'COMPLETED';
    schedule.endTime = new Date();
    await schedule.save();

    await Request.updateMany({ _id: { $in: schedule.requests }, status: 'ACCEPTED' }, { $set: { status: 'COMPLETED', completedAt: new Date() } });

    const history = await History.find({ collector: req.user.id, collectedAt: { $gte: forDate } }).populate('farmer', 'name');
    const { generateCollectionReport } = await import('../utils/pdfGenerator.js');
    const filePath = await generateCollectionReport({ collector: { _id: req.user.id, name: (await Collector.findById(req.user.id)).name }, history, forDate });

    res.json({ message: 'Day completed', report: filePath });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
