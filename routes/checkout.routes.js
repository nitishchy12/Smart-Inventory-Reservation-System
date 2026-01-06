const express = require('express');
const CheckoutController = require('../controllers/checkout.controller');

const router = express.Router();

// POST /api/checkout/confirm - Confirm a reservation
router.post('/confirm', CheckoutController.confirmCheckout);

// POST /api/checkout/cancel - Cancel a reservation
router.post('/cancel', CheckoutController.cancelCheckout);

// GET /api/checkout/reservation/:reservationId - Get reservation details
router.get('/reservation/:reservationId', CheckoutController.getReservation);

// GET /api/checkout/user/:userId/reservations - Get user's reservations
router.get('/user/:userId/reservations', CheckoutController.getUserReservations);

module.exports = router;