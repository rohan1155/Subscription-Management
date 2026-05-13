const mongoose = require('mongoose');

const planSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Plan name is required'],
    maxlength: [100, 'Plan name cannot exceed 100 characters'],
    trim: true,
  },
  description: {
    type: String,
    required: [true, 'Plan description is required'],
    trim: true,
  },
  price: {
    type: Number,
    required: [true, 'Plan price is required'],
    min: [0, 'Price cannot be negative'],
  },
  durationDays: {
    type: Number,
    required: [true, 'Plan duration is required'],
    min: [1, 'Duration must be at least 1 day'],
  },
  features: {
    type: [String],
    default: [],
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Plan', planSchema);
