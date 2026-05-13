const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cron = require('node-cron');
require('dotenv').config();

const requestIdMiddleware = require('./middleware/requestId');
const logger = require('./utils/logger');

// Route imports
const authRoutes = require('./routes/authRoutes');
const planRoutes = require('./routes/planRoutes');
const subscriptionRoutes = require('./routes/subscriptionRoutes');
const adminRoutes = require('./routes/adminRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const webhookRoutes = require('./routes/webhookRoutes');

// Scheduled job imports
const { checkSubscriptions } = require('./utils/notifier');
const { processDunning } = require('./services/billingService');
const { runReconciliation } = require('./utils/reconciler');

const app = express();

// --- Global Middleware ---
app.use(cors());
app.use(express.json());
app.use(requestIdMiddleware); // Attach request ID (Section 5.13)

// --- Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/webhooks', webhookRoutes);

app.get('/', (req, res) => {
  res.json({ msg: 'Subscription Management API is running' });
});

// --- Database Connection ---
mongoose.connect(process.env.MONGO_URI)
  .then(() => logger.info('MongoDB connected'))
  .catch((err) => logger.error('MongoDB connection error', { error: err.message }));

// --- Scheduled Jobs (Section 5.3.1, 4.6, 5.8) ---

// Run subscription expiry check daily at midnight
cron.schedule('0 0 * * *', () => {
  logger.info('Cron: running subscription expiry check');
  checkSubscriptions();
});

// Run dunning for failed payments every 6 hours (Section 4.6)
cron.schedule('0 */6 * * *', () => {
  logger.info('Cron: running dunning process');
  processDunning();
});

// Run reconciliation nightly at 2 AM (Section 5.8)
cron.schedule('0 2 * * *', () => {
  logger.info('Cron: running nightly reconciliation');
  runReconciliation();
});

// --- Start Server ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
});
