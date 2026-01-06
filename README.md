# Smart Inventory Reservation System

A full-stack inventory management system that prevents overselling by temporarily reserving products during checkout and automatically restoring stock if a purchase is not completed.

## Problem Statement

In e-commerce platforms, multiple users often try to purchase the same product simultaneously. This can cause:

- Overselling of limited stock
- Inventory getting stuck due to abandoned carts
- Poor user experience during flash sales

This project solves these issues using time-based inventory reservations with automatic expiry handling.

## Key Features

- Temporary Inventory Reservation (5-minute hold)
- Automatic Expiry & Inventory Restoration
- Safe Concurrent Requests
- Real-time Inventory Updates
- Cancel Reservation Support
- Confirm Purchase Flow
- Interactive Frontend Dashboard

## How It Works

1. User reserves a product → inventory is reduced temporarily
2. Reservation expires automatically after a fixed time
3. If expired or cancelled → inventory is restored
4. If confirmed → purchase is completed

This ensures inventory is never oversold and never blocked permanently.

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB, Mongoose
- **Expiry Handling**: TTL Index + Cleanup Jobs
- **Frontend**: HTML, CSS, JavaScript
- **UUID**: Unique reservation IDs

## Project Structure

```
backend/
├── server.js
├── config/
│   └── db.js
├── models/
│   ├── Inventory.js
│   └── Reservation.js
├── controllers/
│   ├── inventory.controller.js
│   └── checkout.controller.js
├── routes/
│   ├── inventory.routes.js
│   └── checkout.routes.js
├── services/
│   └── reservation.service.js
├── utils/
│   └── cleanupExpired.js
└── public/
    └── index.html
```

## Quick Start

### Prerequisites
- Node.js (v14+)
- MongoDB (local or Atlas)

### Installation
```bash
npm install
```

### Start MongoDB
```bash
mongod
```

### Run the App
```bash
npm start
```

### Open in Browser
- Frontend: http://localhost:3000
- Health Check: http://localhost:3000/api/health

## API Endpoints

### Reserve Inventory
```http
POST /api/inventory/reserve
{
  "sku": "IPHONE15",
  "quantity": 1,
  "userId": "user123"
}
```

### Confirm Purchase
```http
POST /api/checkout/confirm
{
  "reservationId": "uuid"
}
```

### Cancel Reservation
```http
POST /api/checkout/cancel
{
  "reservationId": "uuid"
}
```

### Get Inventory
```http
GET /api/inventory
```

## Testing Scenarios

1. Reserve → Confirm Purchase
2. Reserve → Cancel Reservation
3. Reserve → Wait for Expiry → Inventory Restored
4. Multiple tabs reserving last item

## Sample Products

- iPhone 15 Pro Max – 10 units
- MacBook Pro M3 – 5 units
- AirPods Pro – 20 units
- iPad Pro – 8 units
- Apple Watch Series 9 – 15 units

## Safety & Reliability

- Input validation on all APIs
- Automatic cleanup of expired reservations
- Inventory consistency guaranteed
- Graceful error handling

## Future Improvements

- User authentication
- Payment gateway integration
- Admin inventory dashboard
- Email notifications
- Cloud deployment

## Why This Project Matters

- Prevents revenue loss from overselling
- Ensures fair checkout experience
- Handles real-world e-commerce edge cases
- Demonstrates full-stack development skills


