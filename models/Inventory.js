const mongoose = require('mongoose');
const inventorySchema = new mongoose.Schema({
  sku: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true
  },
  productName: {
    type: String,
    required: true,
    trim: true
  },
  totalQuantity: {
    type: Number,
    required: true,
    min: 0
  },
  availableQuantity: {
    type: Number,
    required: true,
    min: 0
  },
  price: {
    type: Number,
    required: true,
    min: 0
  }
}, {
  timestamps: true
});

// Index for faster queries
inventorySchema.index({ sku: 1 });

// Validation to ensure available quantity never exceeds total
inventorySchema.pre('save', function(next) {
  if (this.availableQuantity > this.totalQuantity) {
    return next(new Error('Available quantity cannot exceed total quantity'));
  }
  next();
});

module.exports = mongoose.model('Inventory', inventorySchema);