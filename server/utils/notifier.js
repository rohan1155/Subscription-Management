const Subscription = require('../models/Subscription');
const Notification = require('../models/Notification');
const { renderTemplate } = require('./notificationTemplates');
const logger = require('./logger');

/**
 * Subscription Expiry Checking Algorithm (Section 5.3.1).
 *
 * 1. Retrieve all subscriptions where status is 'active'
 * 2. For each subscription, calculate daysRemaining = endDate - currentDate
 * 3. If 0 < daysRemaining <= 7: create renewal reminder notification (if not already sent)
 * 4. If daysRemaining <= 0: update status to 'expired', create expiry notification
 *
 * Uses template-based notification messages (Section 4.6).
 */
async function checkSubscriptions() {
  try {
    const now = new Date();
    const activeSubscriptions = await Subscription.find({ status: 'active' })
      .populate('planId', 'name')
      .populate('userId', 'name email');

    for (const sub of activeSubscriptions) {
      const timeDiff = sub.endDate.getTime() - now.getTime();
      const daysRemaining = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

      if (daysRemaining <= 0) {
        // Subscription has expired
        sub.status = 'expired';
        await sub.save();

        // Create expiry notification (check if one already exists)
        const existingExpiry = await Notification.findOne({
          subscriptionId: sub._id,
          type: 'expiry',
        });

        if (!existingExpiry) {
          const message = renderTemplate('expiry', { planName: sub.planId.name });
          await Notification.create({
            userId: sub.userId._id,
            subscriptionId: sub._id,
            message,
            type: 'expiry',
          });
          logger.info('Expiry notification created', { userId: sub.userId.email, plan: sub.planId.name });
        }
      } else if (daysRemaining <= 7) {
        // Check if a renewal reminder already exists for this cycle
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const existingReminder = await Notification.findOne({
          subscriptionId: sub._id,
          type: 'renewal',
          sentAt: { $gte: sevenDaysAgo },
        });

        if (!existingReminder) {
          const message = renderTemplate('renewal', {
            planName: sub.planId.name,
            daysRemaining,
          });
          await Notification.create({
            userId: sub.userId._id,
            subscriptionId: sub._id,
            message,
            type: 'renewal',
          });
          logger.info('Renewal reminder created', {
            userId: sub.userId.email,
            plan: sub.planId.name,
            daysRemaining,
          });
        }
      }
    }
  } catch (err) {
    logger.error('Notifier: error checking subscriptions', { error: err.message });
  }
}

module.exports = { checkSubscriptions };
