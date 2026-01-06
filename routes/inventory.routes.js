const express = require('express');
const InventoryController = require('../controllers/inventory.controller');

const router = express.Router();

// GET /api/inventory - Get all inventory items
router.get('/', InventoryController.getAllInventory);

// POST /api/inventory - Create new inventory item
router.post('/', InventoryController.createInventory);

// POST /api/inventory/reserve - Reserve inventory for checkout
router.post('/reserve', InventoryController.reserveInventory);

// GET /api/inventory/:sku - Get specific inventory item
router.get('/:sku', InventoryController.getInventory);

module.exports = router;