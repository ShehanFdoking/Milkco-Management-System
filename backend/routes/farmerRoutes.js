const express = require('express');
const router = express.Router();
const User = require('../models/User'); // adjust path
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// existing imports...
const {
  createRequest,
  cancelRequest,
  getMilkHistory,
  getRequestTimeRemaining,
} = require('../controllers/farmerController');

// middlewares
const { protect, farmer } = require('../middlewares/authMiddleware');

// ✅ Farmer registration
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    // hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const farmer = new User({
      name,
      email,
      password: hashedPassword,
      role: 'farmer',
    });

    await farmer.save();

    res.status(201).json({ message: 'Farmer registered successfully', farmer });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ Farmer login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const farmer = await User.findOne({ email, role: 'farmer' });
    if (!farmer) {
      return res.status(404).json({ message: 'Farmer not found' });
    }

    // compare passwords
    const isMatch = await bcrypt.compare(password, farmer.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // generate JWT
    const token = jwt.sign(
      { id: farmer._id, role: farmer.role },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      token,
      user: {
        id: farmer._id,
        name: farmer.name,
        email: farmer.email,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ Existing protected routes
router.post('/request', protect, farmer, createRequest);
router.put('/request/:id/cancel', protect, farmer, cancelRequest);
router.get('/history', protect, farmer, getMilkHistory);
router.get('/request-time', protect, farmer, getRequestTimeRemaining);

module.exports = router;
