const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const subscriptionController = require('../controllers/subscriptionController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

// All admin routes are protected
router.use(authMiddleware, adminMiddleware);

router.get('/analytics', analyticsController.getAnalytics);
router.get('/subscriptions', subscriptionController.getAllSubscriptions);
router.get('/users', analyticsController.getUsers);

module.exports = router;
