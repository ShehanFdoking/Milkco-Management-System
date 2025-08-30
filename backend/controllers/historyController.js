import History from '../models/History.js';

// Get all history for a specific farmer
export const farmerHistory = async (req, res) => {
  try {
    const { farmerId } = req.params;
    const list = await History.find({ farmer: farmerId }).sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get all history for a specific collector
export const collectorHistory = async (req, res) => {
  try {
    const { collectorId } = req.params;
    const list = await History.find({ collector: collectorId }).sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
