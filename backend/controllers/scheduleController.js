import Schedule from '../models/Schedule.js';
import { forDateConsidering8AM } from '../utils/time.js';

// Get today's schedule for the collector
export const getTodaySchedule = async (req, res) => {
  try {
    const forDate = forDateConsidering8AM();
    const schedule = await Schedule.findOne({ collector: req.user.id, forDate })
      .populate({
        path: 'requests',
        select: 'farmer lane status',
        populate: { path: 'farmer', select: 'name' }
      });
    res.json(schedule || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Set the order of lanes for today's schedule
export const setLanesOrder = async (req, res) => {
  try {
    const { lanesOrder } = req.body; // ["Lane A", "Lane B", ...]
    const forDate = forDateConsidering8AM();
    const schedule = await Schedule.findOneAndUpdate(
      { collector: req.user.id, forDate },
      { $set: { lanesOrder } },
      { new: true, upsert: true }
    );
    res.json(schedule);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
