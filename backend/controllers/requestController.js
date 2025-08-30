import Request from '../models/Request.js';
import { forDateConsidering8AM } from '../utils/time.js';

// Collector dashboard: show all requests for today (pending + accepted + cancelled states)
export const listForCollectorDashboard = async (req, res) => {
  try {
    const forDate = forDateConsidering8AM();
    const requests = await Request.find({ collector: req.user.id, forDate })
      .populate('farmer', 'name location');
    res.json(requests);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
