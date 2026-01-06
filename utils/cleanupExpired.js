const mongoose = require('mongoose');
const Inventory = require('../models/Inventory');
const Reservation = require('../models/Reservation');

/**
 * Cleanup expired reservations and restore inventory
 * This runs as a background job to handle expired reservations before TTL deletion
 */
async function cleanupExpiredReservations() {
  const session = await mongoose.startSession();
  
  try {
    session.startTransaction();
    
    // Find expired reservations that are still marked as RESERVED
    const expiredReservations = await Reservation.find({
      status: 'RESERVED',
      expiresAt: { $lt: new Date() }
    }).session(session);
    
    if (expiredReservations.length === 0) {
      await session.commitTransaction();
      return { cleaned: 0 };
    }
    
    console.log(`Cleaning up ${expiredReservations.length} expired reservations`);
    
    // Group by SKU to batch inventory updates
    const skuUpdates = {};
    const reservationIds = [];
    
    for (const reservation of expiredReservations) {
      if (!skuUpdates[reservation.sku]) {
        skuUpdates[reservation.sku] = 0;
      }
      skuUpdates[reservation.sku] += reservation.quantity;
      reservationIds.push(reservation._id);
    }
    
    // Update inventory for each SKU
    for (const [sku, quantityToRestore] of Object.entries(skuUpdates)) {
      await Inventory.updateOne(
        { sku },
        { $inc: { availableQuantity: quantityToRestore } },
        { session }
      );
      console.log(`Restored ${quantityToRestore} units of ${sku}`);
    }
    
    // Mark reservations as expired (they'll be deleted by TTL later)
    await Reservation.updateMany(
      { _id: { $in: reservationIds } },
      { status: 'EXPIRED' },
      { session }
    );
    
    await session.commitTransaction();
    
    console.log(`Cleaned up ${expiredReservations.length} expired reservations`);
    return { cleaned: expiredReservations.length };
    
  } catch (error) {
    await session.abortTransaction();
    console.error('Cleanup failed:', error);
    throw error;
  } finally {
    session.endSession();
  }
}

/**
 * Emergency cleanup for any reservations that might have been missed
 * This handles edge cases where the main cleanup might have failed
 */
async function emergencyInventoryCheck() {
  try {
    console.log('Running emergency inventory consistency check...');
    
    // Find all active reservations
    const activeReservations = await Reservation.find({ status: 'RESERVED' });
    
    // Group by SKU
    const reservedBySku = {};
    for (const reservation of activeReservations) {
      if (!reservedBySku[reservation.sku]) {
        reservedBySku[reservation.sku] = 0;
      }
      reservedBySku[reservation.sku] += reservation.quantity;
    }
    
    // Check inventory consistency
    const inventoryItems = await Inventory.find({});
    let inconsistencies = 0;
    
    for (const item of inventoryItems) {
      const reservedQty = reservedBySku[item.sku] || 0;
      const expectedAvailable = item.totalQuantity - reservedQty;
      
      if (item.availableQuantity !== expectedAvailable) {
        console.log(`Inconsistency found for ${item.sku}: Available=${item.availableQuantity}, Expected=${expectedAvailable}`);
        
        // Fix the inconsistency
        await Inventory.updateOne(
          { sku: item.sku },
          { availableQuantity: expectedAvailable }
        );
        
        inconsistencies++;
        console.log(`Fixed inventory for ${item.sku}`);
      }
    }
    
    if (inconsistencies === 0) {
      console.log('Inventory is consistent');
    } else {
      console.log(`Fixed ${inconsistencies} inventory inconsistencies`);
    }
    
    return { fixed: inconsistencies };
    
  } catch (error) {
    console.error('Emergency check failed:', error);
    throw error;
  }
}

/**
 * Initialize sample inventory data for testing
 */
async function initializeSampleData() {
  try {
    const existingCount = await Inventory.countDocuments();
    
    if (existingCount > 0) {
      console.log('Sample data already exists');
      return;
    }
    
    const sampleProducts = [
      {
        sku: 'IPHONE15',
        productName: 'iPhone 15 Pro Max',
        totalQuantity: 10,
        availableQuantity: 10,
        price: 1199.99
      },
      {
        sku: 'MACBOOK',
        productName: 'MacBook Pro M3',
        totalQuantity: 5,
        availableQuantity: 5,
        price: 2499.99
      },
      {
        sku: 'AIRPODS',
        productName: 'AirPods Pro 2nd Gen',
        totalQuantity: 20,
        availableQuantity: 20,
        price: 249.99
      },
      {
        sku: 'IPAD',
        productName: 'iPad Pro 12.9"',
        totalQuantity: 8,
        availableQuantity: 8,
        price: 1099.99
      },
      {
        sku: 'WATCH',
        productName: 'Apple Watch Series 9',
        totalQuantity: 15,
        availableQuantity: 15,
        price: 399.99
      }
    ];
    
    await Inventory.insertMany(sampleProducts);
    console.log('Sample inventory data created successfully');
    
  } catch (error) {
    console.error('Failed to initialize sample data:', error);
  }
}

module.exports = {
  cleanupExpiredReservations,
  emergencyInventoryCheck,
  initializeSampleData
};