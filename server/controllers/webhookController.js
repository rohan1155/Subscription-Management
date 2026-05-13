const WebhookEvent = require('../models/WebhookEvent');
const Invoice = require('../models/Invoice');
const Subscription = require('../models/Subscription');
const Transaction = require('../models/Transaction');
const { verifyWebhookSignature } = require('../services/billingService');
const logger = require('../utils/logger');

/**
 * Handle incoming payment webhook (Section 5.8).
 *
 * The webhook handler is made idempotent by recording each webhook
 * event ID in a dedicated collection and silently ignoring duplicates.
 * Webhook signatures are also verified against the gateway's shared
 * secret to prevent spoofed events from altering subscription state.
 *
 * POST /api/webhooks/payment
 */
exports.handlePaymentWebhook = async (req, res) => {
  try {
    const signature = req.headers['x-webhook-signature'] || '';
    const { eventId, type, data } = req.body;

    if (!eventId || !type) {
      return res.status(400).json({ msg: 'Missing eventId or type' });
    }

    // Verify webhook signature
    if (!verifyWebhookSignature(req.body, signature)) {
      logger.warn('Webhook signature verification failed', { eventId }, req);
      return res.status(401).json({ msg: 'Invalid webhook signature' });
    }

    // Check for duplicate event (idempotency)
    const existing = await WebhookEvent.findOne({ eventId });
    if (existing) {
      logger.info('Duplicate webhook event ignored', { eventId }, req);
      return res.status(200).json({ msg: 'Event already processed', status: 'ignored' });
    }

    // Record the event
    const webhookEvent = await WebhookEvent.create({
      eventId,
      source: 'payment_gateway',
      type,
      payload: req.body,
      processedAt: new Date(),
      status: 'processed',
    });

    // Process based on event type
    switch (type) {
      case 'payment.success': {
        if (data?.invoiceId) {
          const invoice = await Invoice.findById(data.invoiceId);
          if (invoice) {
            invoice.status = 'paid';
            invoice.paidAt = new Date();
            await invoice.save();

            await Transaction.create({
              invoiceId: invoice._id,
              userId: invoice.userId,
              type: 'charge',
              amount: invoice.amount,
              status: 'success',
              gatewayRef: data.gatewayRef || `wh_${eventId}`,
            });
          }
        }
        break;
      }
      case 'payment.failed': {
        if (data?.invoiceId) {
          const invoice = await Invoice.findById(data.invoiceId);
          if (invoice) {
            invoice.status = 'failed';
            await invoice.save();

            await Transaction.create({
              invoiceId: invoice._id,
              userId: invoice.userId,
              type: 'charge',
              amount: invoice.amount,
              status: 'failed',
              gatewayRef: data.gatewayRef || `wh_${eventId}`,
            });
          }
        }
        break;
      }
      case 'subscription.cancelled': {
        if (data?.subscriptionId) {
          const sub = await Subscription.findById(data.subscriptionId);
          if (sub && sub.status === 'active') {
            sub.status = 'cancelled';
            await sub.save();
          }
        }
        break;
      }
      default:
        logger.info('Unhandled webhook event type', { type, eventId }, req);
    }

    logger.info('Webhook event processed', { eventId, type }, req);
    res.json({ msg: 'Webhook processed', eventId, status: 'processed' });
  } catch (err) {
    logger.error('Webhook processing error', { error: err.message }, req);
    res.status(500).json({ msg: 'Webhook processing failed' });
  }
};
