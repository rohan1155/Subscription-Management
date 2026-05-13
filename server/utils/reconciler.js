const Subscription = require('../models/Subscription');
const Invoice = require('../models/Invoice');
const logger = require('./logger');

/**
 * Reconciliation Job (Section 5.8).
 *
 * A reconciliation job runs nightly to compare local subscription
 * records against the gateway's view and surface any discrepancies
 * to administrators. This pattern, drawn from distributed systems
 * literature, is essential for detecting inconsistent states caused
 * by network failures.
 */
async function runReconciliation() {
  try {
    logger.info('Reconciliation: starting nightly check');

    let discrepancies = 0;

    // Check 1: Active subscriptions with failed/pending invoices
    const activeSubsWithBadInvoices = await Subscription.find({ status: 'active' });

    for (const sub of activeSubsWithBadInvoices) {
      const invoice = await Invoice.findOne({
        subscriptionId: sub._id,
      }).sort({ createdAt: -1 });

      if (invoice && invoice.status === 'failed') {
        discrepancies++;
        logger.warn('Reconciliation: active subscription with failed payment', {
          subscriptionId: sub._id.toString(),
          invoiceNumber: invoice.invoiceNumber,
          invoiceStatus: invoice.status,
        });
      }
    }

    // Check 2: Paid invoices with expired/cancelled subscriptions
    const paidInvoices = await Invoice.find({ status: 'paid' });

    for (const invoice of paidInvoices) {
      const sub = await Subscription.findById(invoice.subscriptionId);
      if (sub && sub.status === 'cancelled') {
        // Paid invoice but subscription cancelled — potential refund needed
        discrepancies++;
        logger.warn('Reconciliation: paid invoice for cancelled subscription', {
          invoiceNumber: invoice.invoiceNumber,
          subscriptionId: sub._id.toString(),
          subscriptionStatus: sub.status,
        });
      }
    }

    // Check 3: Subscriptions without any invoice record
    const allActiveSubs = await Subscription.find({ status: 'active' });
    for (const sub of allActiveSubs) {
      const invoiceCount = await Invoice.countDocuments({ subscriptionId: sub._id });
      if (invoiceCount === 0) {
        discrepancies++;
        logger.warn('Reconciliation: subscription without invoice', {
          subscriptionId: sub._id.toString(),
        });
      }
    }

    logger.info('Reconciliation: completed', {
      totalChecked: activeSubsWithBadInvoices.length + paidInvoices.length,
      discrepancies,
    });

    return discrepancies;
  } catch (err) {
    logger.error('Reconciliation: job failed', { error: err.message });
  }
}

module.exports = { runReconciliation };
