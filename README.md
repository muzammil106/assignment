# Flash Deal API

High-performance backend API for flash sales with concurrency handling using NestJS, Redis, and MongoDB.

## Features
- **Product Management**: Create and view products with real-time stock.
- **Fair Reservation**: Users can reserve products for 10 minutes (Cart).
- **Concurrency Safety**: Uses Redis Lua scripts to prevent overselling.
- **Auto Expiry**: Automatically releases stock if reservation expires (Shadow Key Pattern).
- **Checkout**: Converts reservations into permanent orders.

## Tech Stack
- NestJS (Framework)
- MongoDB (Database via Mongoose)
- Redis (Caching, Locking, Lua Scripts, Pub/Sub)
- TypeScript

## Prerequisites
- Node.js (v18+)
- MongoDB server running locally on port 27017 (or update `.env`)
- Redis server running locally on port 6379 (or update `.env`)

## Installation

```bash
npm install
```

## Running the app

```bash
# development
npm run start:dev
```

## Testing using Postman
1. Import `flash-deal-api.postman_collection.json` into Postman.
2. Ensure API is running at `http://localhost:3000`.
3. Use the requests in the following order:
   - **Products -> Create Product**: Initialize a product (e.g., iPhone 15, Stock 100).
   - **Cart -> Reserve Item**: Reserve 1 item.
   - **Cart -> Get Cart**: Verify reservation.
   - **Products -> Get Product**: Check `realTimeAvailableStock` decreased.
   - **Checkout -> Checkout Order**: Finalize purchase.
   - **Products -> Get Product**: Verify simple stock is permanent.

## Configuration
Env variables are in `.env`:
```
MONGO_URI=mongodb://localhost:27017/flash-deal
REDIS_HOST=localhost
REDIS_PORT=6379
```

## Architecture Notes
- **Reservation**: Uses `reservation:{userId}:{sku}` for data and `shadow:reservation:...` for expiry notification.
- **Stock**: `stock:{sku}` in Redis acts as the barrier for concurrency.
- **Order**: Permanent record in MongoDB.
