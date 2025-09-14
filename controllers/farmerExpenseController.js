const mongoose = require('mongoose');
const FarmerExpense = require('../models/FarmerExpense');
const Farmer = require('../models/Farmer');

// Get all expenses for a specific farmer (paginated)
const getFarmerExpenses = async (req, res) => {
  try {
    const { farmerId } = req.params;
    const userId = req.user._id;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const skip = (page - 1) * limit;

    console.log('🔍 Getting farmer expenses for farmer:', farmerId, 'user:', userId);

    // Verify farmer belongs to the authenticated user
    const farmer = await Farmer.findOne({ _id: farmerId, userId });
    if (!farmer) {
      return res.status(404).json({ error: 'Farmer not found' });
    }

    const query = { 
      farmerId: farmerId,
      createdBy: userId,
      // Exclude crop-specific expenses (unit-based ledger entries)
      // Only show farmer's personal expenses (cash_advance, personal_expense, etc.)
      type: { $ne: 'crop_specific' }
    };

    const [expenses, total] = await Promise.all([
      FarmerExpense.find(query)
        .populate('farmerId', 'name phone')
        .sort({ date: -1, _id: -1 })
        .skip(skip)
        .limit(limit),
      FarmerExpense.countDocuments(query)
    ]);

    console.log('📊 Found farmer expenses:', expenses.length, 'total:', total);
    res.json({
      data: expenses,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Error in getFarmerExpenses:', error);
    res.status(500).json({ error: 'Error fetching farmer expenses' });
  }
};

// Add a new expense for a farmer
const addFarmerExpense = async (req, res) => {
  try {
    const { farmerId } = req.params;
    const { amount, reason, date, type, status, notes, cropId, category, distributionRule } = req.body;
    const userId = req.user._id;

    console.log('💰 Adding farmer expense for farmer:', farmerId, 'data:', req.body);

    // Verify farmer belongs to the authenticated user
    const farmer = await Farmer.findOne({ _id: farmerId, userId });
    if (!farmer) {
      return res.status(404).json({ error: 'Farmer not found' });
    }

    // Validate required fields
    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'Valid amount is required' });
    }
    if (!reason || !reason.trim()) {
      return res.status(400).json({ error: 'Reason is required' });
    }

    const farmerExpense = new FarmerExpense({
      farmerId,
      createdBy: userId,
      amount,
      reason: reason.trim(),
      date: date || new Date(),
      type: type || 'cash_advance',
      status: status || 'pending',
      notes: notes ? notes.trim() : undefined,
      // Add crop-specific fields if provided
      cropId: cropId || undefined,
      category: category || undefined,
      distributionRule: distributionRule || undefined
    });

    await farmerExpense.save();
    
    // Populate farmer details before sending response
    await farmerExpense.populate('farmerId', 'name phone');
    
    console.log('✅ Farmer expense created successfully:', {
      id: farmerExpense._id,
      farmerId: farmerExpense.farmerId,
      amount: farmerExpense.amount,
      cropId: farmerExpense.cropId,
      type: farmerExpense.type,
      category: farmerExpense.category
    });
    res.status(201).json(farmerExpense);
  } catch (error) {
    console.error('Error in addFarmerExpense:', error);
    res.status(500).json({ error: `Error adding farmer expense: ${error.message}` });
  }
};

// Update a farmer expense
const updateFarmerExpense = async (req, res) => {
  try {
    const { expenseId } = req.params;
    const userId = req.user._id;
    const updateData = req.body;

    console.log('🔄 Updating farmer expense:', expenseId, 'with data:', updateData);

    const farmerExpense = await FarmerExpense.findOneAndUpdate(
      { _id: expenseId, createdBy: userId },
      { ...updateData, updatedAt: new Date() },
      { new: true }
    ).populate('farmerId', 'name phone');

    if (!farmerExpense) {
      return res.status(404).json({ error: 'Farmer expense not found' });
    }

    console.log('✅ Farmer expense updated:', farmerExpense);
    res.json(farmerExpense);
  } catch (error) {
    console.error('Error in updateFarmerExpense:', error);
    res.status(500).json({ error: `Error updating farmer expense: ${error.message}` });
  }
};

// Delete a farmer expense
const deleteFarmerExpense = async (req, res) => {
  try {
    const { expenseId } = req.params;
    const userId = req.user._id;

    console.log('🗑️ Deleting farmer expense:', expenseId);

    const farmerExpense = await FarmerExpense.findOneAndDelete({
      _id: expenseId,
      createdBy: userId
    });

    if (!farmerExpense) {
      return res.status(404).json({ error: 'Farmer expense not found' });
    }

    console.log('✅ Farmer expense deleted:', expenseId);
    res.json({ message: 'Farmer expense deleted successfully' });
  } catch (error) {
    console.error('Error in deleteFarmerExpense:', error);
    res.status(500).json({ error: `Error deleting farmer expense: ${error.message}` });
  }
};

// Get farmer expense summary
const getFarmerExpenseSummary = async (req, res) => {
  try {
    const { farmerId } = req.params;
    const userId = req.user._id;

    console.log('📊 Getting farmer expense summary for farmer:', farmerId);

    // Verify farmer belongs to the authenticated user
    const farmer = await Farmer.findOne({ _id: farmerId, userId });
    if (!farmer) {
      return res.status(404).json({ error: 'Farmer not found' });
    }

    // Get all expenses for this farmer (exclude crop-specific expenses)
    const expenses = await FarmerExpense.find({
      farmerId: farmerId,
      createdBy: userId,
      // Only include farmer's personal expenses, not crop-specific ones
      type: { $ne: 'crop_specific' }
    });

    // Calculate summary manually
    const summary = {
      totalExpenses: expenses.length,
      totalAmount: expenses.reduce((sum, exp) => sum + exp.amount, 0),
      pendingAmount: expenses.filter(exp => exp.status === 'pending').reduce((sum, exp) => sum + exp.amount, 0),
      settledAmount: expenses.filter(exp => exp.status === 'settled').reduce((sum, exp) => sum + exp.amount, 0),
      byType: {}
    };

    // Group by type
    expenses.forEach(exp => {
      if (!summary.byType[exp.type]) {
        summary.byType[exp.type] = 0;
      }
      summary.byType[exp.type] += exp.amount;
    });

    console.log('📈 Farmer expense summary:', summary);
    res.json(summary);
  } catch (error) {
    console.error('Error in getFarmerExpenseSummary:', error);
    res.status(500).json({ error: 'Error fetching farmer expense summary' });
  }
};

// Get all farmer expenses for a user (across all farmers)
const getAllFarmerExpensesByUser = async (req, res) => {
  try {
    const userId = req.user._id;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const skip = (page - 1) * limit;

    console.log('🔍 Getting all farmer expenses for user:', userId);

    const query = { createdBy: userId };

    const [expenses, total] = await Promise.all([
      FarmerExpense.find(query)
        .populate('farmerId', 'name phone')
        .sort({ date: -1, _id: -1 })
        .skip(skip)
        .limit(limit),
      FarmerExpense.countDocuments(query)
    ]);

    console.log('📊 Found total farmer expenses:', expenses.length, 'total:', total);
    res.json({
      data: expenses,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Error in getAllFarmerExpensesByUser:', error);
    res.status(500).json({ error: 'Error fetching farmer expenses' });
  }
};

module.exports = {
  getFarmerExpenses,
  addFarmerExpense,
  updateFarmerExpense,
  deleteFarmerExpense,
  getFarmerExpenseSummary,
  getAllFarmerExpensesByUser
};