const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Farmer'
  },
  cropId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Crop',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['loan', 'expense'],
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  description: {
    type: String,
    trim: true
  },
  category: {
    type: String,
    enum: ['seeds', 'fertilizer', 'pesticide', 'labor', 'equipment', 'transport', 'tractor', 'other'],
    default: 'other'
  },
  date: {
    type: Date,
    default: Date.now
  },
  notes: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['pending', 'paid'],
    default: 'pending'
  },
  paidAmount: {
    type: Number,
    default: 0
  },
  paidDate: Date,
  // New distribution fields
  distributionRule: {
    type: String,
    enum: ['landlord_only', 'share_based', 'custom', 'farmer_only', 'farmer_specific'],
    default: 'landlord_only'
  },
  distribution: [{
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Farmer',
      required: true
    },
    percent: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    amount: {
      type: Number,
      required: true
    }
  }],
  // Unit-based calculation fields
  useUnitCalculation: {
    type: Boolean,
    default: false
  },
  ratePerUnit: {
    type: Number
  },
  unit: {
    type: String,
    enum: ['kg', 'bags', 'liters', 'hours', 'days', 'persons', 'bottles', 'packets', 'trips', 'km', 'pieces'],
    default: 'pieces'
  },
  farmerQuantities: {
    type: Map,
    of: Number,
    default: {}
  },
  farmerLedgerEntries: [{
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Farmer',
      required: true
    },
    quantity: {
      type: Number,
      required: true
    },
    amount: {
      type: Number,
      required: true
    },
    category: String,
    unit: String
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
});

// Indexes for faster queries
expenseSchema.index({ cropId: 1 });
expenseSchema.index({ createdBy: 1 });
expenseSchema.index({ type: 1 });
expenseSchema.index({ status: 1 });
expenseSchema.index({ category: 1 });

const Expense = mongoose.model('Expense', expenseSchema);

module.exports = Expense;
