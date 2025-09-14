const Expense = require('../models/Expense');
const FarmerExpense = require('../models/FarmerExpense');
const Crop = require('../models/Crop');

// Get all expenses for a specific crop (paginated)
const getExpensesByCrop = async (req, res) => {
  try {
    const { cropId } = req.params;
    const userId = req.user._id;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const skip = (page - 1) * limit;

    console.log('🔍 Getting expenses for crop:', cropId, 'user:', userId);
    console.log('🔍 This will fetch regular crop expenses and farmer expenses, but will exclude farmer expenses that are part of unit-based calculations to avoid duplicates');

    // Get regular crop expenses
    const cropExpenseQuery = { 
      cropId: cropId,
      createdBy: userId 
    };

    // Get crop-specific farmer expenses (exclude those that are part of unit-based calculations)
    const farmerExpenseQuery = {
      cropId: cropId,
      createdBy: userId,
      type: 'crop_specific',
      // Only include farmer expenses that are NOT part of unit-based calculations
      $or: [
        { ratePerUnit: { $exists: false } },
        { ratePerUnit: null }
      ]
    };

    // Fetch both types of expenses and count them
    const [cropExpenses, farmerExpenses, cropExpenseCount, farmerExpenseCount] = await Promise.all([
      Expense.find(cropExpenseQuery)
        .populate('distribution.farmerId', 'name')
        .populate('farmerLedgerEntries.farmerId', 'name')
        .sort({ date: -1, _id: -1 }),
      FarmerExpense.find(farmerExpenseQuery)
        .populate('farmerId', 'name')
        .sort({ date: -1, _id: -1 }),
      Expense.countDocuments(cropExpenseQuery),
      FarmerExpense.countDocuments(farmerExpenseQuery)
    ]);

    console.log('🔍 Raw farmer expenses found:', farmerExpenses.length);
    console.log('🔍 Sample farmer expense:', farmerExpenses[0]);

    // Combine and format expenses
    const combinedExpenses = [];
    
    // Add regular crop expenses
    cropExpenses.forEach(expense => {
      combinedExpenses.push({
        ...expense.toObject(),
        expenseType: 'crop',
        title: expense.title || 'Crop Expense'
      });
    });
    
    // Add farmer expenses as expense-like objects
    farmerExpenses.forEach(expense => {
      combinedExpenses.push({
        ...expense.toObject(),
        expenseType: 'farmer',
        title: `${expense.farmerId?.name || 'Farmer'} - ${expense.category || 'Expense'}`,
        description: expense.reason,
        category: expense.category || 'other'
      });
    });
    
    // Sort combined expenses by date
    combinedExpenses.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    // Apply pagination to combined results
    const total = cropExpenseCount + farmerExpenseCount;
    const paginatedExpenses = combinedExpenses.slice(skip, skip + limit);

    console.log('📊 Found expenses for crop - Regular:', cropExpenses.length, 'Farmer:', farmerExpenses.length, 'total:', total);
    res.json({
      data: paginatedExpenses,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Error in getExpensesByCrop:', error);
    res.status(500).json({ error: 'Error fetching expenses' });
  }
};

// Add a new expense for a crop
const addExpense = async (req, res) => {
  try {
    const { cropId } = req.params;
    const { 
      title, amount, description, category, date, notes, type, 
      distributionRule, distribution, useUnitCalculation, 
      ratePerUnit, unit, farmerQuantities, farmerLedgerEntries 
    } = req.body;
    const userId = req.user._id;

    console.log('💰 Adding expense with data:', {
      cropId,
      title,
      amount,
      useUnitCalculation,
      distributionRule,
      farmerLedgerEntries: farmerLedgerEntries?.length || 0,
      distributionLength: distribution?.length || 0
    });

    // Get crop details for automatic distribution
    const crop = await Crop.findById(cropId).populate('farmers.farmerId', 'name');
    if (!crop) {
      return res.status(404).json({ error: 'Crop not found' });
    }

    let finalDistribution = [];
    
    if (useUnitCalculation) {
      // For unit-based calculation, distribution is handled via farmerLedgerEntries
      console.log('🔢 Using unit-based calculation');
      finalDistribution = [];
    } else if (distributionRule === 'custom' && distribution) {
      // Use custom distribution provided
      finalDistribution = distribution;
    } else if (distributionRule === 'landlord_only') {
      // No distribution - landlord pays everything
      finalDistribution = [];
    } else if (distributionRule === 'share_based') {
      // Calculate share-based distribution
      finalDistribution = crop.farmers.map(farmer => {
        let farmerAmount = 0;
        let percent = 0;
        
        if (farmer.shareType === 'half') {
          farmerAmount = amount / 2;
          percent = 50;
        } else if (farmer.shareType === 'quarter') {
          farmerAmount = amount / 4;
          percent = 25;
        }
        
        return {
          farmerId: farmer.farmerId._id,
          percent: percent,
          amount: Math.round(farmerAmount * 100) / 100
        };
      }).filter(dist => dist.amount > 0);
    } else if (distributionRule === 'farmer_only') {
      // Equal distribution among all farmers
      const farmerCount = crop.farmers.length;
      const amountPerFarmer = farmerCount > 0 ? amount / farmerCount : 0;
      
      finalDistribution = crop.farmers.map(farmer => ({
        farmerId: farmer.farmerId._id,
        percent: farmerCount > 0 ? Math.round((100 / farmerCount) * 100) / 100 : 0,
        amount: Math.round(amountPerFarmer * 100) / 100
      }));
    }

    const expense = new Expense({
      cropId,
      title,
      amount,
      description,
      category: category || 'other',
      date: date || new Date(),
      notes,
      type: type || 'expense',
      distributionRule: distributionRule || 'landlord_only',
      distribution: finalDistribution,
      useUnitCalculation: useUnitCalculation || false,
      ratePerUnit: ratePerUnit || undefined,
      unit: unit || undefined,
      farmerQuantities: farmerQuantities || {},
      farmerLedgerEntries: farmerLedgerEntries || [],
      createdBy: userId
    });

    console.log('💰 Creating new expense:', expense);
    await expense.save();
    
    // If using unit calculation, create individual farmer ledger entries
    if (useUnitCalculation && farmerLedgerEntries && farmerLedgerEntries.length > 0) {
      console.log('📝 Creating farmer ledger entries:', farmerLedgerEntries.length);
      
      for (const entry of farmerLedgerEntries) {
        try {
          const farmerExpense = new FarmerExpense({
            farmerId: entry.farmerId,
            createdBy: userId,
            amount: entry.amount,
            reason: `${title} - ${entry.quantity} ${entry.unit}`,
            date: date || new Date(),
            type: 'crop_specific',
            category: entry.category || category,
            status: 'pending',
            notes: `Unit-based expense: ${entry.quantity} ${entry.unit} @ Rs.${ratePerUnit}/${entry.unit}`,
            cropId: cropId,
            // Additional unit-based fields
            quantity: entry.quantity,
            unit: entry.unit,
            ratePerUnit: ratePerUnit
          });
          
          await farmerExpense.save();
          console.log('✅ Created farmer ledger entry for:', entry.farmerId);
        } catch (ledgerError) {
          console.error('❌ Error creating farmer ledger entry:', ledgerError);
        }
      }
    }
    
    // Populate the distribution farmers before sending response
    await expense.populate('distribution.farmerId', 'name');
    await expense.populate('farmerLedgerEntries.farmerId', 'name');
    
    console.log('✅ Expense created successfully with ID:', expense._id);
    res.status(201).json(expense);
  } catch (error) {
    console.error('❌ Error in addExpense:', error);
    res.status(500).json({ error: `Error adding expense: ${error.message}` });
  }
};

// Update an expense
const updateExpense = async (req, res) => {
  try {
    const { expenseId } = req.params;
    const userId = req.user._id;
    const updateData = req.body;

    console.log('🔄 Updating expense:', expenseId, 'with data:', updateData);

    // Get the existing expense first
    const existingExpense = await Expense.findOne({ _id: expenseId, createdBy: userId });
    if (!existingExpense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    // If amount or distributionRule is being updated, recalculate distribution
    if (updateData.amount !== undefined || updateData.distributionRule !== undefined) {
      const newAmount = updateData.amount || existingExpense.amount;
      const newDistributionRule = updateData.distributionRule || existingExpense.distributionRule;
      
      // Get crop details for distribution recalculation
      const crop = await Crop.findById(existingExpense.cropId).populate('farmers.farmerId', 'name');
      if (!crop) {
        return res.status(404).json({ error: 'Crop not found' });
      }

      let recalculatedDistribution = [];
      
      // Only recalculate if not using unit calculation
      if (!existingExpense.useUnitCalculation && !updateData.useUnitCalculation) {
        if (newDistributionRule === 'share_based') {
          // Recalculate share-based distribution with new amount
          recalculatedDistribution = crop.farmers.map(farmer => {
            let farmerAmount = 0;
            let percent = 0;
            
            if (farmer.shareType === 'half') {
              farmerAmount = newAmount / 2;
              percent = 50;
            } else if (farmer.shareType === 'quarter') {
              farmerAmount = newAmount / 4;
              percent = 25;
            }
            
            return {
              farmerId: farmer.farmerId._id,
              percent: percent,
              amount: Math.round(farmerAmount * 100) / 100
            };
          }).filter(dist => dist.amount > 0);
        } else if (newDistributionRule === 'farmer_only') {
          // Recalculate equal distribution with new amount
          const farmerCount = crop.farmers.length;
          const amountPerFarmer = farmerCount > 0 ? newAmount / farmerCount : 0;
          
          recalculatedDistribution = crop.farmers.map(farmer => ({
            farmerId: farmer.farmerId._id,
            percent: farmerCount > 0 ? Math.round((100 / farmerCount) * 100) / 100 : 0,
            amount: Math.round(amountPerFarmer * 100) / 100
          }));
        } else if (newDistributionRule === 'custom' && updateData.distribution) {
          // Use provided custom distribution
          recalculatedDistribution = updateData.distribution;
        } else if (newDistributionRule === 'landlord_only') {
          // No distribution - landlord pays everything
          recalculatedDistribution = [];
        }
        
        // Update the distribution in updateData
        updateData.distribution = recalculatedDistribution;
        console.log('🔄 Recalculated distribution:', recalculatedDistribution);
      }
    }

    const expense = await Expense.findOneAndUpdate(
      { _id: expenseId, createdBy: userId },
      updateData,
      { new: true }
    ).populate('distribution.farmerId', 'name');

    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    console.log('✅ Expense updated successfully with recalculated distribution');
    res.json(expense);
  } catch (error) {
    console.error('Error in updateExpense:', error);
    res.status(500).json({ error: `Error updating expense: ${error.message}` });
  }
};

// Delete an expense
const deleteExpense = async (req, res) => {
  try {
    const { expenseId } = req.params;
    const userId = req.user._id;

    console.log('🗑️ Deleting expense:', expenseId);

    const expense = await Expense.findOneAndDelete({
      _id: expenseId,
      createdBy: userId
    });

    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    res.json({ message: 'Expense deleted successfully' });
  } catch (error) {
    console.error('Error in deleteExpense:', error);
    res.status(500).json({ error: `Error deleting expense: ${error.message}` });
  }
};

// Get expense summary for a crop
const getExpenseSummary = async (req, res) => {
  try {
    const { cropId } = req.params;
    const userId = req.user._id;

    console.log('📈 Getting expense summary for crop:', cropId);

    // Get only regular crop expenses (exclude unit-based farmer ledger entries from count)
    const [cropExpenses, farmerExpenses] = await Promise.all([
      Expense.find({ 
        cropId: cropId,
        createdBy: userId 
      }),
      FarmerExpense.find({
        cropId: cropId,
        createdBy: userId,
        type: 'crop_specific',
        // Only include farmer expenses that are NOT part of unit-based calculations
        $or: [
          { ratePerUnit: { $exists: false } },
          { ratePerUnit: null }
        ]
      })
    ]);

    // Count only actual expenses, not unit-based ledger entries
    const totalExpenses = cropExpenses.length + farmerExpenses.length;
    const totalAmount = 
      cropExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0) +
      farmerExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);

    const summary = {
      totalExpenses,
      totalAmount,
      byCategory: {},
      byType: {},
      byExpenseType: {
        crop: cropExpenses.length,
        farmer: farmerExpenses.length
      }
    };

    // Calculate by category for crop expenses
    cropExpenses.forEach(expense => {
      const category = expense.category || 'other';
      const type = expense.type || 'expense';
      
      summary.byCategory[category] = (summary.byCategory[category] || 0) + expense.amount;
      summary.byType[type] = (summary.byType[type] || 0) + expense.amount;
    });
    
    // Calculate by category for farmer expenses (only non-unit-based)
    farmerExpenses.forEach(expense => {
      const category = expense.category || 'other';
      const type = 'farmer_crop_specific';
      
      summary.byCategory[category] = (summary.byCategory[category] || 0) + expense.amount;
      summary.byType[type] = (summary.byType[type] || 0) + expense.amount;
    });

    console.log('📊 Corrected expense summary (excluding unit-based ledger entries):', summary);
    res.json(summary);
  } catch (error) {
    console.error('Error in getExpenseSummary:', error);
    res.status(500).json({ error: 'Error fetching expense summary' });
  }
};

module.exports = {
  getExpensesByCrop,
  addExpense,
  updateExpense,
  deleteExpense,
  getExpenseSummary
};