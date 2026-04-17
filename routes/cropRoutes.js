const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getAllCrops, getFarmerCrops, addCrop, updateCrop, completeCrop, distributeCrop, deleteCrop } = require('../controllers/cropController');

// Get all crops
router.get('/', protect, getAllCrops);

// Get crops for a farmer
router.get('/farmer/:farmerId', protect, getFarmerCrops);

// Add a new crop
router.post('/', protect, addCrop);

// Update a crop
router.put('/:cropId', protect, updateCrop);

// Delete a crop
router.delete('/:id', protect, deleteCrop);

// Complete a crop
router.post('/:cropId/complete', protect, completeCrop);

// Distribute crop among farmers
router.post('/:cropId/distribute', protect, distributeCrop);

module.exports = router;
