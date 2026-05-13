const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const express = require('express');

let mongoServer;

/**
 * Create a fresh Express app with all routes mounted — used by supertest.
 * We don't call app.listen(); supertest handles that internally.
 */
function createApp() {
  // Set required env vars for the test environment
  process.env.JWT_SECRET = 'test_jwt_secret_key';

  const app = express();
  app.use(express.json());

  const authRoutes = require('../routes/authRoutes');
  const planRoutes = require('../routes/planRoutes');
  const subscriptionRoutes = require('../routes/subscriptionRoutes');
  const adminRoutes = require('../routes/adminRoutes');
  const notificationRoutes = require('../routes/notificationRoutes');
  const webhookRoutes = require('../routes/webhookRoutes');

  app.use('/api/auth', authRoutes);
  app.use('/api/plans', planRoutes);
  app.use('/api/subscriptions', subscriptionRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/webhooks', webhookRoutes);

  return app;
}

/**
 * Connect to in-memory MongoDB before all tests.
 */
async function connectDB() {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
}

/**
 * Drop all collections after each test to ensure isolation.
 */
async function clearDB() {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
}

/**
 * Disconnect and stop MongoDB after all tests.
 */
async function disconnectDB() {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongoServer.stop();
}

module.exports = { createApp, connectDB, clearDB, disconnectDB };
