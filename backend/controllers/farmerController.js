import Farmer from '../models/Farmer.js';
import Request from '../models/Request.js';
import { signToken } from '../middleware/auth.js';
import { forDateConsidering8AM, isAfterEightAM } from '../utils/time.js';
import { notifyCollectorNewRequest, notifyCollectorCancel, notifyDashboardUpdate } from '../utils/notifications.js';

// Register Farmer
export const registerFarmer = async (req, res) => {
  try {
    const farmer = new Farmer(req.body);
    await farmer.save();
    const token = signToken(farmer._id, 'farmer');
    res.status(201).json({ token, farmer });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// Login Farmer
export const loginFarmer = async (req, res) => {
  try {
    const { phone, password } = req.body;
    const farmer = await Farmer.findOne({ phone });
    if (!farmer || !(await farmer.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const token = signToken(farmer._id, 'farmer');
    res.json({ token, farmer });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Create Request
export const createRequest = async (req, res) => {
  try {
    const { collectorId, lane } = req.body;
    if (!collectorId || !lane) return res.status(400).json({ message: 'collectorId and lane required' });

    const forDate = forDateConsidering8AM();
    const request = await Request.create({ farmer: req.user.id, collector: collectorId, lane, forDate });

    notifyCollectorNewRequest(collectorId, { requestId: request._id, lane, forDate });
    notifyDashboardUpdate(collectorId);

    res.status(201).json(request);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Cancel Request
export const cancelRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const request = await Request.findById(requestId);
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (request.farmer.toString() !== req.user.id) return res.status(403).json({ message: 'Not your request' });

    const after8 = isAfterEightAM();

    if (request.status === 'PENDING') {
      request.status = 'CANCELLED_BY_FARMER';
      request.cancelledAt = new Date();
      await request.save();
      notifyCollectorCancel(request.collector.toString(), { requestId });
      notifyDashboardUpdate(request.collector.toString());
      return res.json({ message: after8 ? 'Cancelled after 8AM' : 'Cancelled before accept' });
    }

    if (request.status === 'ACCEPTED') {
      request.status = 'CANCELLED_AFTER_ACCEPT';
      request.cancelledAt = new Date();
      await request.save();
      notifyDashboardUpdate(request.collector.toString());
      return res.json({ message: 'Marked cancelled after accept' });
    }

    res.status(400).json({ message: 'Cannot cancel at this stage' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Farmer History
export const myHistory = async (req, res) => {
  res.redirect(`/api/history/farmer/${req.user.id}`);
};
