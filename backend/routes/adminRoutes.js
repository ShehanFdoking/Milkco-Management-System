const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  searchUsers,
  createUser,
  updateUser,
  deleteUser,
} = require('../controllers/adminController');
const { protect, admin } = require('../middlewares/authMiddleware');

router.route('/users')
  .get(protect, admin, getAllUsers)
  .post(protect, admin, createUser);

router.get('/users/search', protect, admin, searchUsers);

router.route('/users/:id')
  .put(protect, admin, updateUser)
  .delete(protect, admin, deleteUser);

module.exports = router;