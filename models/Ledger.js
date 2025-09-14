const mongoose = require('mongoose');

const ledgerSchema = new mongoose.Schema({
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Farmer',
    required: true
  },
  transactionType: {
    type: String,
    enum: ['advance', 'expense', 'deposit'],
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  description: String,
  date: {
    type: Date,
    default: Date.now
  },
  balanceAfterTransaction: {
    type: Number,
    required: true
  }
});

// Index for faster queries
ledgerSchema.index({ farmerId: 1 });
ledgerSchema.index({ date: -1 });

const Ledger = mongoose.model('Ledger', ledgerSchema);

module.exports = Ledger;
