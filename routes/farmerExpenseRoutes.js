const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getFarmerExpenses,
  addFarmerExpense,
  updateFarmerExpense,
  deleteFarmerExpense,
  getFarmerExpenseSummary,
  getAllFarmerExpensesByUser
} = require('../controllers/farmerExpenseController');

// All routes require authentication
router.use(protect);

// Get all farmer expenses for authenticated user
router.get('/', getAllFarmerExpensesByUser);

// Get expenses for a specific farmer
router.get('/farmer/:farmerId', getFarmerExpenses);

// Get expense summary for a specific farmer
router.get('/farmer/:farmerId/summary', getFarmerExpenseSummary);

// Add new expense for a farmer
router.post('/farmer/:farmerId', addFarmerExpense);

// Update a farmer expense
router.put('/:expenseId', updateFarmerExpense);

// Delete a farmer expense
router.delete('/:expenseId', deleteFarmerExpense);

module.exports = router;