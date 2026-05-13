const express = require('express');
const router = express.Router();
const webhookController = require('../controllers/webhookController');

// Webhook endpoint — no auth required (verified via signature)
router.post('/payment', webhookController.handlePaymentWebhook);

module.exports = router;
