const Shop = require('../models/Shop');

// Create new shop
exports.createShop = async (req, res) => {
  try {
    const { name, address, salesRepId } = req.body;
    
    const shop = new Shop({
      name,
      address,
      salesRepId
    });

    const savedShop = await shop.save();
    
    res.status(201).json({
      success: true,
      shop: savedShop
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// Get all shops
exports.getAllShops = async (req, res) => {
  try {
    const shops = await Shop.find().populate('salesRepId', 'name');
    
    res.status(200).json({
      success: true,
      shops
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Update shop
exports.updateShop = async (req, res) => {
  try {
    const { name, address, salesRepId } = req.body;
    
    const shop = await Shop.findByIdAndUpdate(
      req.params.id,
      { name, address, salesRepId },
      { new: true }
    );

    if (!shop) {
      return res.status(404).json({
        success: false,
        message: "Shop not found"
      });
    }

    res.status(200).json({
      success: true,
      shop
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Delete shop
exports.deleteShop = async (req, res) => {
  try {
    const shop = await Shop.findByIdAndDelete(req.params.id);

    if (!shop) {
      return res.status(404).json({
        success: false,
        message: "Shop not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Shop deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};