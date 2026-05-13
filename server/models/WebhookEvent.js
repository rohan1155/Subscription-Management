const mongoose = require('mongoose');

/**
 * WebhookEvent Model (Section 5.8).
 *
 * Records each webhook event ID in a dedicated collection to ensure
 * idempotent processing. Duplicate events are silently ignored.
 * Webhook signatures are verified against the gateway's shared secret.
 */
const webhookEventSchema = new mongoose.Schema({
  eventId: {
    type: String,
    required: true,
    unique: true,
  },
  source: {
    type: String,
    required: true,
    default: 'payment_gateway',
  },
  type: {
    type: String,
    required: true,
  },
  payload: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
  },
  processedAt: {
    type: Date,
    default: null,
  },
  status: {
    type: String,
    enum: ['processed', 'ignored', 'failed'],
    default: 'processed',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('WebhookEvent', webhookEventSchema);
