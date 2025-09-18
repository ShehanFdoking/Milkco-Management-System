const express = require('express');
const router = express.Router();
const {
  getPendingRequests,
  acceptRequest,
  getSchedule,
  startRide,
  completeLane,
  deleteRequestFromSchedule,
  getCollectionHistory,
  generateHistoryPDF,
} = require('../controllers/collectorController');
const { protect, collector } = require('../middlewares/authMiddleware');

router.get('/requests', protect, collector, getPendingRequests);
router.put('/requests/:id/accept', protect, collector, acceptRequest);
router.get('/schedule', protect, collector, getSchedule);
router.put('/schedule/start', protect, collector, startRide);
router.put('/schedule/lane/:laneId/complete', protect, collector, completeLane);
router.delete('/schedule/request/:id', protect, collector, deleteRequestFromSchedule);
router.get('/history', protect, collector, getCollectionHistory);
router.get('/history/pdf', protect, collector, generateHistoryPDF);

module.exports = router;