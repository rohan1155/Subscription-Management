const mongoose = require('mongoose');

/**
 * Transaction Model (Section 5.12).
 *
 * Append-only ledger of all payment transactions. Each state transition
 * is recorded as an immutable entry, consistent with the event-sourced
 * design principles discussed in the literature review (Section 2.6).
 */
const transactionSchema = new mongoose.Schema({
  invoiceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Invoice',
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  type: {
    type: String,
    enum: ['charge', 'refund', 'credit'],
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    enum: ['success', 'failed', 'pending'],
    default: 'pending',
  },
  gatewayRef: {
    type: String,
    default: null,
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
}, {
  timestamps: true,
});

transactionSchema.index({ invoiceId: 1 });
transactionSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
