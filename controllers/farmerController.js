const Farmer = require('../models/Farmer');

// Create a new farmer
exports.createFarmer = async (req, res) => {
  try {
    const { name, phone, address } = req.body;
    
    const farmer = await Farmer.create({
      userId: req.user._id, // This will come from auth middleware
      name,
      phone,
      address
    });

    res.status(201).json({
      success: true,
      data: farmer
    });
  } catch (error) {
    console.error('Create farmer error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating farmer'
    });
  }
};

// Get all farmers for the logged-in user
exports.getFarmers = async (req, res) => {
  try {
    const farmers = await Farmer.find({ userId: req.user._id })
      .sort({ createdAt: -1 }); // Newest first

    res.json({
      success: true,
      data: farmers
    });
  } catch (error) {
    console.error('Get farmers error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching farmers'
    });
  }
};

// Get a single farmer by ID
exports.getFarmer = async (req, res) => {
  try {
    const farmer = await Farmer.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!farmer) {
      return res.status(404).json({
        success: false,
        message: 'Farmer not found'
      });
    }

    res.json({
      success: true,
      data: farmer
    });
  } catch (error) {
    console.error('Get farmer error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching farmer'
    });
  }
};

// Update a farmer
exports.updateFarmer = async (req, res) => {
  try {
    const { name, phone, address } = req.body;

    const farmer = await Farmer.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!farmer) {
      return res.status(404).json({
        success: false,
        message: 'Farmer not found'
      });
    }

    farmer.name = name || farmer.name;
    farmer.phone = phone || farmer.phone;
    farmer.address = address || farmer.address;

    await farmer.save();

    res.json({
      success: true,
      data: farmer
    });
  } catch (error) {
    console.error('Update farmer error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating farmer'
    });
  }
};

// Delete a farmer
exports.deleteFarmer = async (req, res) => {
  try {
    const farmer = await Farmer.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!farmer) {
      return res.status(404).json({
        success: false,
        message: 'Farmer not found'
      });
    }

    res.json({
      success: true,
      message: 'Farmer deleted successfully'
    });
  } catch (error) {
    console.error('Delete farmer error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting farmer'
    });
  }
};
