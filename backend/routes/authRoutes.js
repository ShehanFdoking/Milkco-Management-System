const express = require('express');
const router = express.Router();
const {
  register,
  login,
  changePassword,
  forgotPassword,
  resetPassword,
  enable2FA,
  verify2FA,
} = require('../controllers/authController');
const { protect } = require('../middlewares/authMiddleware');

router.post('/register', register);
router.post('/login', login);
router.put('/password', protect, changePassword);
router.post('/forgot-password', forgotPassword);
router.put('/reset-password/:token', resetPassword);
router.put('/enable-2fa', protect, enable2FA);
router.post('/verify-2fa', protect, verify2FA);

module.exports = router;