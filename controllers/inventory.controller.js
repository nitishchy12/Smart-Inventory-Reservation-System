const Inventory = require('../models/Inventory');
const Reservation = require('../models/Reservation');
const ReservationService = require('../services/reservation.service');

class InventoryController {
  
  /**
   * GET /api/inventory/:sku
   * Get inventory details for a specific SKU
   */
  static async getInventory(req, res) {
    try {
      const { sku } = req.params;
      
      const inventory = await Inventory.findOne({ sku: sku.toUpperCase() });
      
      if (!inventory) {
        return res.status(404).json({
          success: false,
          error: 'Product not found'
        });
      }
      
      // Get active reservations count for additional info
      const activeReservations = await Reservation.countDocuments({
        sku: inventory.sku,
        status: 'RESERVED',
        expiresAt: { $gt: new Date() }
      });
      
      res.json({
        success: true,
        data: {
          sku: inventory.sku,
          productName: inventory.productName,
          totalQuantity: inventory.totalQuantity,
          availableQuantity: inventory.availableQuantity,
          price: inventory.price,
          activeReservations,
          lastUpdated: inventory.updatedAt
        }
      });
      
    } catch (error) {
      console.error('Get inventory error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch inventory'
      });
    }
  }
  
  /**
   * POST /api/inventory/reserve
   * Reserve inventory for checkout
   */
  static async reserveInventory(req, res) {
    try {
      const { sku, quantity, userId } = req.body;
      
      // Validation
      if (!sku || !quantity || !userId) {
        return res.status(400).json({
          success: false,
          error: 'SKU, quantity, and userId are required'
        });
      }
      
      if (quantity <= 0 || !Number.isInteger(quantity)) {
        return res.status(400).json({
          success: false,
          error: 'Quantity must be a positive integer'
        });
      }
      
      const result = await ReservationService.reserveInventory(
        sku.toUpperCase(),
        quantity,
        userId
      );
      
      res.status(201).json({
        success: true,
        data: result
      });
      
    } catch (error) {
      console.error('Reserve inventory error:', error);
      
      if (error.message.includes('Product not found')) {
        return res.status(404).json({
          success: false,
          error: error.message
        });
      }
      
      if (error.message.includes('Insufficient inventory')) {
        return res.status(400).json({
          success: false,
          error: error.message
        });
      }
      
      res.status(500).json({
        success: false,
        error: 'Failed to reserve inventory'
      });
    }
  }
  
  /**
   * GET /api/inventory
   * Get all inventory items (for admin/listing purposes)
   */
  static async getAllInventory(req, res) {
    try {
      const { page = 1, limit = 10 } = req.query;
      const skip = (page - 1) * limit;
      
      const inventory = await Inventory.find({})
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit));
      
      const total = await Inventory.countDocuments();
      
      res.json({
        success: true,
        data: {
          inventory,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            pages: Math.ceil(total / limit)
          }
        }
      });
      
    } catch (error) {
      console.error('Get all inventory error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch inventory list'
      });
    }
  }
  
  /**
   * POST /api/inventory
   * Create new inventory item (for admin purposes)
   */
  static async createInventory(req, res) {
    try {
      const { sku, productName, totalQuantity, price } = req.body;
      
      if (!sku || !productName || totalQuantity === undefined || !price) {
        return res.status(400).json({
          success: false,
          error: 'SKU, productName, totalQuantity, and price are required'
        });
      }
      
      if (totalQuantity < 0 || price < 0) {
        return res.status(400).json({
          success: false,
          error: 'Total quantity and price must be non-negative'
        });
      }
      
      const inventory = new Inventory({
        sku: sku.toUpperCase(),
        productName,
        totalQuantity,
        availableQuantity: totalQuantity, // Initially all items are available
        price
      });
      
      await inventory.save();
      
      res.status(201).json({
        success: true,
        data: inventory,
        message: 'Inventory created successfully'
      });
      
    } catch (error) {
      console.error('Create inventory error:', error);
      
      if (error.code === 11000) {
        return res.status(400).json({
          success: false,
          error: 'SKU already exists'
        });
      }
      
      res.status(500).json({
        success: false,
        error: 'Failed to create inventory'
      });
    }
  }
}

module.exports = InventoryController;