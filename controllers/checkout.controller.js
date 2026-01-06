const ReservationService = require('../services/reservation.service');
const Reservation = require('../models/Reservation');

class CheckoutController {
  
  /**
   * POST /api/checkout/confirm
   * Confirm a reservation (complete purchase)
   */
  static async confirmCheckout(req, res) {
    try {
      const { reservationId } = req.body;
      
      if (!reservationId) {
        return res.status(400).json({
          success: false,
          error: 'Reservation ID is required'
        });
      }
      
      const result = await ReservationService.confirmReservation(reservationId);
      
      res.json({
        success: true,
        data: result
      });
      
    } catch (error) {
      console.error('Confirm checkout error:', error);
      
      if (error.message.includes('not found')) {
        return res.status(404).json({
          success: false,
          error: error.message
        });
      }
      
      if (error.message.includes('expired') ||
          error.message.includes('no longer valid')) {
        return res.status(400).json({
          success: false,
          error: error.message
        });
      }
      
      res.status(500).json({
        success: false,
        error: 'Failed to confirm checkout'
      });
    }
  }
  
  /**
   * POST /api/checkout/cancel
   * Cancel a reservation and restore inventory
   */
  static async cancelCheckout(req, res) {
    try {
      const { reservationId } = req.body;
      
      if (!reservationId) {
        return res.status(400).json({
          success: false,
          error: 'Reservation ID is required'
        });
      }
      
      const result = await ReservationService.cancelReservation(reservationId);
      
      res.json({
        success: true,
        data: result
      });
      
    } catch (error) {
      console.error('Cancel checkout error:', error);
      
      if (error.message.includes('not found')) {
        return res.status(404).json({
          success: false,
          error: error.message
        });
      }
      
      if (error.message.includes('Cannot cancel')) {
        return res.status(400).json({
          success: false,
          error: error.message
        });
      }
      
      res.status(500).json({
        success: false,
        error: 'Failed to cancel checkout'
      });
    }
  }
  
  /**
   * GET /api/checkout/reservation/:reservationId
   * Get reservation details
   */
  static async getReservation(req, res) {
    try {
      const { reservationId } = req.params;
      
      const reservation = await ReservationService.getReservation(reservationId);
      
      res.json({
        success: true,
        data: reservation
      });
      
    } catch (error) {
      console.error('Get reservation error:', error);
      
      if (error.message.includes('not found')) {
        return res.status(404).json({
          success: false,
          error: error.message
        });
      }
      
      res.status(500).json({
        success: false,
        error: 'Failed to fetch reservation'
      });
    }
  }
  
  /**
   * GET /api/checkout/user/:userId/reservations
   * Get all reservations for a user
   */
  static async getUserReservations(req, res) {
    try {
      const { userId } = req.params;
      const { status, page = 1, limit = 10 } = req.query;
      
      const skip = (page - 1) * limit;
      const filter = { userId };
      
      if (status) {
        filter.status = status.toUpperCase();
      }
      
      const reservations = await Reservation
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit));
      
      const total = await Reservation.countDocuments(filter);
      
      // Add remaining time for active reservations
      const enrichedReservations = reservations.map(reservation => ({
        ...reservation.toObject(),
        expiresIn: reservation.getRemainingTime()
      }));
      
      res.json({
        success: true,
        data: {
          reservations: enrichedReservations,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            pages: Math.ceil(total / limit)
          }
        }
      });
      
    } catch (error) {
      console.error('Get user reservations error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch user reservations'
      });
    }
  }
}

module.exports = CheckoutController;