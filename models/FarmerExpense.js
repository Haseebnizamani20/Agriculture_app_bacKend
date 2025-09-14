const mongoose = require('mongoose');

const farmerExpenseSchema = new mongoose.Schema({
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Farmer',
    required: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  cropId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Crop',
    required: false // Optional for crop-specific expenses
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  reason: {
    type: String,
    required: true,
    trim: true
  },
  date: {
    type: Date,
    required: true
  },
  category: {
    type: String,
    enum: ['fertilizer', 'seeds', 'pesticide', 'water', 'labor', 'equipment', 'other', 'cash_advance'],
    default: 'other'
  },
  type: {
    type: String,
    enum: ['cash_advance', 'personal_expense', 'emergency_fund', 'other', 'crop_specific'],
    default: 'cash_advance'
  },
  distributionRule: {
    type: String,
    enum: ['landlord_only', 'farmer_only', 'share_based'],
    default: 'landlord_only'
  },
  status: {
    type: String,
    enum: ['pending', 'settled', 'cancelled'],
    default: 'pending'
  },
  notes: {
    type: String,
    trim: true
  },
  // Unit-based calculation fields
  quantity: {
    type: Number,
    min: 0
  },
  unit: {
    type: String,
    enum: ['kg', 'bags', 'liters', 'hours', 'days', 'persons', 'bottles', 'packets', 'trips', 'km', 'pieces']
  },
  ratePerUnit: {
    type: Number,
    min: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for better query performance
farmerExpenseSchema.index({ farmerId: 1, date: -1 });
farmerExpenseSchema.index({ createdBy: 1 });
farmerExpenseSchema.index({ status: 1 });

// Update the updatedAt field before saving
farmerExpenseSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

const FarmerExpense = mongoose.model('FarmerExpense', farmerExpenseSchema);

module.exports = FarmerExpense;