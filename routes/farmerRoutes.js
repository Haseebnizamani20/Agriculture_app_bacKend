const express = require('express');
const router = express.Router();
const {
  createFarmer,
  getFarmers,
  getFarmer,
  updateFarmer,
  deleteFarmer
} = require('../controllers/farmerController');
const { protect } = require('../middleware/auth');

// Protect all routes
router.use(protect);

// Create a new farmer
router.post('/', createFarmer);

// Get all farmers for logged in user
router.get('/', getFarmers);

// Get single farmer
router.get('/:id', getFarmer);

// Update farmer
router.put('/:id', updateFarmer);

// Delete farmer
router.delete('/:id', deleteFarmer);

module.exports = router;
