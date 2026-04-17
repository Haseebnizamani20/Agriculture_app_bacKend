const Crop = require('../models/Crop');
const Farmer = require('../models/Farmer');

// Get all crops in the system
const getAllCrops = async (req, res) => {
  try {
    // Get crops for the authenticated user
    const userId = req.user._id;
    console.log('🔍 Getting crops for user:', userId);
    
    const crops = await Crop.find({ createdBy: userId })
      .populate('farmers.farmerId', 'name')
      .sort({ createdAt: -1 });
    
    console.log('📊 Found crops for user:', crops.length);
    res.json(crops);
  } catch (error) {
    console.error('Error in getAllCrops:', error);
    res.status(500).json({ error: 'Error fetching crops' });
  }
};

// Get crops created by a specific user
const getCropsByUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const crops = await Crop.find({
      'farmers.farmerId': userId
    }).populate('farmers.farmerId', 'name').sort({ createdAt: -1 });
    res.json(crops);
  } catch (error) {
    console.error('Error in getCropsByUser:', error);
    res.status(500).json({ error: 'Error fetching user crops' });
  }
};

// Get all crops for a farmer
const getFarmerCrops = async (req, res) => {
  try {
    const { farmerId } = req.params;
    const crops = await Crop.find({
      'farmers.farmerId': farmerId
    }).sort({ createdAt: -1 });
    res.json(crops);
  } catch (error) {
    console.error('Error in getFarmerCrops:', error);
    res.status(500).json({ error: 'Error fetching crops' });
  }
};

// Add a new crop
const addCrop = async (req, res) => {
  try {
    const { farmerId, name, totalArea, areaUnit, season, expectedYield, expectedProfit, farmers, createdAt } = req.body;
    const userId = req.user._id;
    
    const cropData = {
      farmers: farmers || [], // Use provided farmers array or empty array
      name,
      totalArea,
      areaUnit,
      season,
      expectedYield,
      expectedProfit,
      createdBy: userId // Associate crop with current user
    };
    
    // If custom createdAt is provided, use it; otherwise let the model default handle it
    if (createdAt) {
      cropData.createdAt = new Date(createdAt);
    }
    
    const crop = new Crop(cropData);

    console.log('🌱 Creating new crop for user:', userId, crop);
    await crop.save();
    res.status(201).json(crop);
  } catch (error) {
    console.error('Error in addCrop:', error);
    res.status(500).json({ error: `Error adding crop: ${error.message}` });
  }
};

// Update a crop
const updateCrop = async (req, res) => {
  try {
    const { cropId } = req.params;
    const { farmerId, name, totalArea, areaUnit, season, expectedYield, expectedProfit, createdAt } = req.body;

    // First find the crop to check if it exists
    const existingCrop = await Crop.findById(cropId);
    if (!existingCrop) {
      return res.status(404).json({ error: 'Crop not found' });
    }

    // If there's a single farmer, update their area
    if (existingCrop.farmers.length === 1) {
      existingCrop.farmers[0].area = totalArea;
    }

    // Update other fields
    existingCrop.name = name;
    existingCrop.totalArea = totalArea;
    existingCrop.areaUnit = areaUnit;
    existingCrop.season = season;
    existingCrop.expectedYield = expectedYield;
    existingCrop.expectedProfit = expectedProfit;
    
    // Update createdAt if provided
    if (createdAt) {
      existingCrop.createdAt = new Date(createdAt);
    }

    await existingCrop.save();
    res.json(existingCrop);
  } catch (error) {
    console.error('Error in updateCrop:', error);
    res.status(500).json({ error: `Error updating crop: ${error.message}` });
  }
};

// Complete a crop
const completeCrop = async (req, res) => {
  try {
    const { cropId } = req.params;
    const { actualYield, actualProfit } = req.body;

    const crop = await Crop.findByIdAndUpdate(
      cropId,
      {
        $set: {
          status: 'completed',
          actualYield,
          actualProfit,
          endDate: new Date()
        }
      },
      { new: true }
    );

    if (!crop) {
      return res.status(404).json({ error: 'Crop not found' });
    }

    res.json(crop);
    } catch (error) {
      res.status(500).json({ error: 'Error completing crop' });
    }
  };

// Distribute crop among farmers
const distributeCrop = async (req, res) => {
  try {
    const { cropId } = req.params;
    const { farmers } = req.body;

    // Validate input
    if (!Array.isArray(farmers)) {
      return res.status(400).json({ error: 'Farmers must be an array' });
    }

    // Find the crop
    const crop = await Crop.findById(cropId);
    if (!crop) {
      return res.status(404).json({ error: 'Crop not found' });
    }

    // Calculate total distributed area
    const totalDistributedArea = farmers.reduce((sum, item) => sum + item.area, 0);

    // Ensure the total distributed area matches the crop's total area
    if (Math.abs(totalDistributedArea - crop.totalArea) > 0.01) {
      return res.status(400).json({ 
        error: 'Total distributed area must match crop total area',
        totalDistributed: totalDistributedArea,
        cropTotal: crop.totalArea
      });
    }

    // Validate that all farmers exist
    const farmerIds = farmers.map(f => f.farmerId);
    const existingFarmers = await Farmer.find({ _id: { $in: farmerIds } });
    
    if (existingFarmers.length !== farmerIds.length) {
      return res.status(400).json({ error: 'One or more farmers not found' });
    }

    // Update the crop with new farmer distribution
    crop.farmers = farmers;
    await crop.save();

    res.json(crop);
  } catch (error) {
    console.error('Error in distributeCrop:', error);
    res.status(500).json({ error: `Error distributing crop: ${error.message}` });
  }
};

// Delete a crop
const deleteCrop = async (req, res) => {
  try {
    const cropId = req.params.cropId || req.params.id;
    
    const crop = await Crop.findByIdAndDelete(cropId);
    if (!crop) {
      return res.status(404).json({ error: 'Crop not found' });
    }

    res.json({ success: true, message: 'Crop deleted' });
  } catch (error) {
    console.error('Error in deleteCrop:', error);
    res.status(500).json({ error: `Error deleting crop: ${error.message}` });
  }
};

module.exports = {
  getAllCrops,
  getCropsByUser,
  getFarmerCrops,
  addCrop,
  updateCrop,
  completeCrop,
  distributeCrop,
  deleteCrop
};
