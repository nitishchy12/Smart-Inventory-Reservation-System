const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const Inventory = require('../models/Inventory');
const Reservation = require('../models/Reservation');

class ReservationService {
  
  /**
   * Reserve inventory for a user
   * Uses best-effort consistency (suitable for hackathon/interview)
   */
  static async reserveInventory(sku, quantity, userId) {
    try {
      // Check if user already has an active reservation for this SKU
      const existingReservation = await Reservation.findOne({
        sku,
        userId,
        status: 'RESERVED',
        expiresAt: { $gt: new Date() }
      });
      
      if (existingReservation) {
        // Idempotent - return existing reservation
        return {
          success: true,
          reservationId: existingReservation.reservationId,
          expiresAt: existingReservation.expiresAt,
          expiresIn: existingReservation.getRemainingTime(),
          message: 'Existing reservation found'
        };
      }
      
      // Find inventory
      const inventory = await Inventory.findOne({ sku });
      
      if (!inventory) {
        throw new Error('Product not found');
      }
      
      if (inventory.availableQuantity < quantity) {
        throw new Error(`Insufficient inventory. Only ${inventory.availableQuantity} items available`);
      }
      
      // Reduce available quantity
      inventory.availableQuantity -= quantity;
      await inventory.save();
      
      // Create reservation
      const reservationId = uuidv4();
      const expiryMinutes = parseInt(process.env.RESERVATION_EXPIRY_MINUTES) || 5;
      const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);
      
      const reservation = new Reservation({
        reservationId,
        sku,
        quantity,
        userId,
        status: 'RESERVED',
        expiresAt
      });
      
      await reservation.save();
      
      return {
        success: true,
        reservationId,
        expiresAt,
        expiresIn: reservation.getRemainingTime(),
        message: 'Inventory reserved successfully'
      };
      
    } catch (error) {
      throw error;
    }
  }
  
  /**
   * Confirm a reservation (complete purchase)
   */
  static async confirmReservation(reservationId) {
    try {
      const reservation = await Reservation.findOne({ reservationId });
      
      if (!reservation) {
        throw new Error('Reservation not found');
      }
      
      // Idempotent - if already confirmed, return success
      if (reservation.status === 'CONFIRMED') {
        return {
          success: true,
          message: 'Reservation already confirmed'
        };
      }
      
      if (reservation.isExpired() || reservation.status !== 'RESERVED') {
        throw new Error('Reservation has expired or is no longer valid');
      }
      
      // Mark as confirmed
      reservation.status = 'CONFIRMED';
      await reservation.save();
      
      return {
        success: true,
        message: 'Purchase confirmed successfully'
      };
      
    } catch (error) {
      throw error;
    }
  }
  
  /**
   * Cancel a reservation and restore inventory
   */
  static async cancelReservation(reservationId) {
    try {
      const reservation = await Reservation.findOne({ reservationId });
      
      if (!reservation) {
        throw new Error('Reservation not found');
      }
      
      // Idempotent - if already cancelled, return success
      if (reservation.status === 'CANCELLED') {
        return {
          success: true,
          message: 'Reservation already cancelled'
        };
      }
      
      if (reservation.status === 'CONFIRMED') {
        throw new Error('Cannot cancel confirmed reservation');
      }
      
      // Only restore inventory if reservation was active
      if (reservation.status === 'RESERVED') {
        const inventory = await Inventory.findOne({ sku: reservation.sku });
        if (inventory) {
          inventory.availableQuantity += reservation.quantity;
          await inventory.save();
        }
      }
      
      // Mark as cancelled
      reservation.status = 'CANCELLED';
      await reservation.save();
      
      return {
        success: true,
        message: 'Reservation cancelled successfully'
      };
      
    } catch (error) {
      throw error;
    }
  }
  
  /**
   * Get reservation details
   */
  static async getReservation(reservationId) {
    const reservation = await Reservation.findOne({ reservationId });
    
    if (!reservation) {
      throw new Error('Reservation not found');
    }
    
    return {
      reservationId: reservation.reservationId,
      sku: reservation.sku,
      quantity: reservation.quantity,
      userId: reservation.userId,
      status: reservation.status,
      expiresAt: reservation.expiresAt,
      expiresIn: reservation.getRemainingTime(),
      createdAt: reservation.createdAt
    };
  }
}

module.exports = ReservationService;