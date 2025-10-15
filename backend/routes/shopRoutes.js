const express = require('express');
const router = express.Router();
const { 
  createShop, 
  getAllShops, 
  updateShop, 
  deleteShop 
} = require('../controllers/shopController');

router.post('/create', createShop);
router.get('/all', getAllShops);
router.put('/update/:id', updateShop);
router.delete('/delete/:id', deleteShop);

module.exports = router;