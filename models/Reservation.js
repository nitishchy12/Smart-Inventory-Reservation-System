const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema({
  reservationId: {
    type: String,
    required: true,
    unique: true
  },
  sku: {
    type: String,
    required: true,
    trim: true,
    uppercase: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  userId: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['RESERVED', 'CONFIRMED', 'CANCELLED', 'EXPIRED'],
    default: 'RESERVED'
  },
  expiresAt: {
    type: Date,
    required: true,
    // TTL index: reservation will be auto-deleted after expiry
    index: { expireAfterSeconds: 300 }
  }
}, {
  timestamps: true
});

// Compound indexes for better query performance
reservationSchema.index({ sku: 1, status: 1 });
reservationSchema.index({ userId: 1, status: 1 });
reservationSchema.index({ reservationId: 1 });
reservationSchema.index({ expiresAt: 1 });

// Method to check if reservation is expired
reservationSchema.methods.isExpired = function() {
  return new Date() > this.expiresAt;
};

// Method to get remaining time in seconds
reservationSchema.methods.getRemainingTime = function() {
  const now = new Date();
  const remaining = Math.max(0, Math.floor((this.expiresAt - now) / 1000));
  return remaining;
};

module.exports = mongoose.model('Reservation', reservationSchema);

