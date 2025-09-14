const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { 
  getExpensesByCrop, 
  addExpense, 
  updateExpense, 
  deleteExpense, 
  getExpenseSummary 
} = require('../controllers/expenseController');

// Get all expenses for a specific crop
router.get('/crop/:cropId', protect, getExpensesByCrop);

// Add a new expense for a crop
router.post('/crop/:cropId', protect, addExpense);

// Update an expense
router.put('/:expenseId', protect, updateExpense);

// Delete an expense
router.delete('/:expenseId', protect, deleteExpense);

// Get expense summary for a crop
router.get('/crop/:cropId/summary', protect, getExpenseSummary);

module.exports = router;