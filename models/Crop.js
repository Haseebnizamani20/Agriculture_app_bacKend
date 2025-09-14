const mongoose = require('mongoose');

const cropSchema = new mongoose.Schema({
  farmers: {
    type: [{
      farmerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Farmer',
        required: true
      },
      area: {
        type: Number,
        required: true
      },
      shareType: {
        type: String,
        enum: ['half', 'quarter', 'none'],
        default: 'none'
      }
    }],
    default: [] // Initialize with empty array
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  totalArea: {
    type: Number,
    required: true
  },
  areaUnit: {
    type: String,
    enum: ['acres', 'hectares'],
    default: 'acres'
  },
  season: {
    type: String,
    enum: ['Rabi', 'Kharif'],
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'completed'],
    default: 'active'
  },
  expectedYield: Number,
  expectedProfit: Number,
  actualYield: Number,
  actualProfit: Number,
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: Date,
  createdAt: {
    type: Date,
    default: Date.now
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
});

// Indexes for faster queries
cropSchema.index({ createdBy: 1 });
cropSchema.index({ status: 1 });
cropSchema.index({ season: 1 });

const Crop = mongoose.model('Crop', cropSchema);

module.exports = Crop;
