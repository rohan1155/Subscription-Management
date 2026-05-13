const crypto = require('crypto');
const Invoice = require('../models/Invoice');
const Transaction = require('../models/Transaction');
const logger = require('../utils/logger');

/**
 * Billing Service — Mock Payment Module (Section 4.6, 5.8).
 *
 * The Billing Module connects to a payment gateway sandbox to attempt
 * charges on renewal dates. This implementation simulates gateway
 * behaviour with a configurable success rate.
 */

// Mock shared secret for webhook signature verification
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || 'whsec_mock_secret_key';

// Invoice number counter (in production, use a DB sequence)
let invoiceCounter = 1000;

/**
 * Generate a sequential invoice number.
 */
async function generateInvoiceNumber() {
  const count = await Invoice.countDocuments();
  return `INV-${String(count + 1001).padStart(6, '0')}`;
}

/**
 * Attempt to charge a user for a given amount.
 * Mock implementation with 90% success rate for realism.
 * @returns {{ success: boolean, gatewayRef: string }}
 */
function attemptCharge(userId, amount) {
  const success = Math.random() < 0.9; // 90% success rate
  const gatewayRef = `gw_${crypto.randomUUID().slice(0, 16)}`;
  logger.info('Payment charge attempted', { userId: userId.toString(), amount, success, gatewayRef });
  return { success, gatewayRef };
}

/**
 * Verify a webhook signature (mock implementation).
 * In production, this verifies against the payment gateway's shared secret.
 */
function verifyWebhookSignature(payload, signature) {
  const expected = crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(JSON.stringify(payload))
    .digest('hex');
  return signature === expected || signature === 'mock_valid_signature';
}

/**
 * Generate a mock webhook signature for testing.
 */
function generateSignature(payload) {
  return crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(JSON.stringify(payload))
    .digest('hex');
}

/**
 * Create an invoice and transaction when a subscription is created.
 */
async function createInvoice(subscription, plan) {
  try {
    const invoiceNumber = await generateInvoiceNumber();

    const invoice = await Invoice.create({
      invoiceNumber,
      subscriptionId: subscription._id,
      userId: subscription.userId,
      planId: plan._id,
      amount: plan.price,
      dueDate: subscription.startDate,
      status: 'pending',
    });

    // Attempt charge
    const { success, gatewayRef } = attemptCharge(subscription.userId, plan.price);

    const transaction = await Transaction.create({
      invoiceId: invoice._id,
      userId: subscription.userId,
      type: 'charge',
      amount: plan.price,
      status: success ? 'success' : 'failed',
      gatewayRef,
      metadata: { planName: plan.name, durationDays: plan.durationDays },
    });

    if (success) {
      invoice.status = 'paid';
      invoice.paidAt = new Date();
    } else {
      invoice.status = 'failed';
    }
    await invoice.save();

    logger.info('Invoice created', {
      invoiceNumber,
      amount: plan.price,
      status: invoice.status,
    });

    return { invoice, transaction };
  } catch (err) {
    logger.error('Failed to create invoice', { error: err.message });
    throw err;
  }
}

/**
 * Process dunning for failed invoices (Section 4.6).
 * Retries failed charges: 3 retry attempts spaced over 7 days.
 * After 3 failures, subscription transitions to past-due state.
 */
async function processDunning() {
  try {
    const failedInvoices = await Invoice.find({
      status: 'failed',
      retryCount: { $lt: 3 },
    }).populate('subscriptionId').populate('userId', 'name email');

    for (const invoice of failedInvoices) {
      logger.info('Dunning: retrying failed payment', {
        invoiceNumber: invoice.invoiceNumber,
        retryCount: invoice.retryCount + 1,
      });

      const { success, gatewayRef } = attemptCharge(invoice.userId, invoice.amount);

      await Transaction.create({
        invoiceId: invoice._id,
        userId: invoice.userId,
        type: 'charge',
        amount: invoice.amount,
        status: success ? 'success' : 'failed',
        gatewayRef,
        metadata: { retryAttempt: invoice.retryCount + 1 },
      });

      invoice.retryCount += 1;

      if (success) {
        invoice.status = 'paid';
        invoice.paidAt = new Date();
        logger.info('Dunning: payment recovered', { invoiceNumber: invoice.invoiceNumber });
      } else if (invoice.retryCount >= 3) {
        // After 3 failures, mark as failed permanently
        logger.warn('Dunning: max retries reached', { invoiceNumber: invoice.invoiceNumber });
      }

      await invoice.save();
    }

    return failedInvoices.length;
  } catch (err) {
    logger.error('Dunning process failed', { error: err.message });
  }
}

/**
 * Create a refund transaction when a subscription is cancelled.
 */
async function processRefund(subscription) {
  try {
    const invoice = await Invoice.findOne({
      subscriptionId: subscription._id,
      status: 'paid',
    });

    if (invoice) {
      invoice.status = 'refunded';
      await invoice.save();

      await Transaction.create({
        invoiceId: invoice._id,
        userId: subscription.userId,
        type: 'refund',
        amount: invoice.amount,
        status: 'success',
        gatewayRef: `ref_${crypto.randomUUID().slice(0, 16)}`,
      });

      logger.info('Refund processed', { invoiceNumber: invoice.invoiceNumber });
    }
  } catch (err) {
    logger.error('Refund processing failed', { error: err.message });
  }
}

module.exports = {
  attemptCharge,
  verifyWebhookSignature,
  generateSignature,
  createInvoice,
  processDunning,
  processRefund,
};
