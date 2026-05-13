const Subscription = require('../models/Subscription');
const Plan = require('../models/Plan');
const billingService = require('../services/billingService');
const logger = require('../utils/logger');

/**
 * Subscribe to a plan
 * POST /api/subscriptions
 */
exports.subscribe = async (req, res) => {
  try {
    const { planId } = req.body;

    if (!planId) {
      return res.status(400).json({ msg: 'Please provide a planId' });
    }

    const plan = await Plan.findById(planId);
    if (!plan || !plan.isActive) {
      return res.status(404).json({ msg: 'Plan not found or is not active' });
    }

    // Check if user already has an active subscription
    const existingActive = await Subscription.findOne({
      userId: req.user.userId,
      status: 'active',
    });

    if (existingActive) {
      return res.status(400).json({ msg: 'You already have an active subscription. Cancel it first to subscribe to a new plan.' });
    }

    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + plan.durationDays);

    const subscription = await Subscription.create({
      userId: req.user.userId,
      planId: plan._id,
      startDate,
      endDate,
      status: 'active',
      paymentStatus: 'paid', // Mock payment — always paid
    });

    // Create invoice and process payment (Section 4.6)
    try {
      await billingService.createInvoice(subscription, plan);
    } catch (billingErr) {
      logger.warn('Invoice creation failed (non-blocking)', { error: billingErr.message }, req);
    }

    logger.info('Subscription created', {
      subscriptionId: subscription._id.toString(),
      planName: plan.name,
    }, req);

    const populated = await Subscription.findById(subscription._id).populate('planId');
    res.status(201).json(populated);
  } catch (err) {
    logger.error('Subscribe error', { error: err.message }, req);
    res.status(500).json({ msg: 'Server error' });
  }
};

/**
 * Get logged-in user's subscriptions
 * GET /api/subscriptions/my
 */
exports.getMySubscriptions = async (req, res) => {
  try {
    const subscriptions = await Subscription.find({ userId: req.user.userId })
      .populate('planId')
      .sort({ createdAt: -1 });

    res.json(subscriptions);
  } catch (err) {
    logger.error('GetMySubscriptions error', { error: err.message }, req);
    res.status(500).json({ msg: 'Server error' });
  }
};

/**
 * Cancel a subscription
 * PUT /api/subscriptions/:id/cancel
 */
exports.cancelSubscription = async (req, res) => {
  try {
    const subscription = await Subscription.findOne({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!subscription) {
      return res.status(404).json({ msg: 'Subscription not found' });
    }

    if (subscription.status !== 'active') {
      return res.status(400).json({ msg: 'Only active subscriptions can be cancelled' });
    }

    subscription.status = 'cancelled';
    await subscription.save();

    // Process refund (Section 4.6)
    try {
      await billingService.processRefund(subscription);
    } catch (refundErr) {
      logger.warn('Refund processing failed (non-blocking)', { error: refundErr.message }, req);
    }

    logger.info('Subscription cancelled', { subscriptionId: subscription._id.toString() }, req);

    const populated = await Subscription.findById(subscription._id).populate('planId');
    res.json({ msg: 'Subscription cancelled successfully', subscription: populated });
  } catch (err) {
    logger.error('CancelSubscription error', { error: err.message }, req);
    res.status(500).json({ msg: 'Server error' });
  }
};

/**
 * Change plan (upgrade/downgrade)
 * PUT /api/subscriptions/change-plan
 * Cancels the current active subscription and creates a new one on the target plan.
 */
exports.changePlan = async (req, res) => {
  try {
    const { planId } = req.body;

    if (!planId) {
      return res.status(400).json({ msg: 'Please provide a planId' });
    }

    const newPlan = await Plan.findById(planId);
    if (!newPlan || !newPlan.isActive) {
      return res.status(404).json({ msg: 'Plan not found or is not active' });
    }

    // Find user's current active subscription
    const currentSub = await Subscription.findOne({
      userId: req.user.userId,
      status: 'active',
    });

    if (!currentSub) {
      return res.status(400).json({ msg: 'No active subscription to change. Please subscribe first.' });
    }

    // Prevent switching to the same plan
    if (currentSub.planId.toString() === planId) {
      return res.status(400).json({ msg: 'You are already subscribed to this plan' });
    }

    // Cancel the current subscription
    currentSub.status = 'cancelled';
    await currentSub.save();

    // Process refund for old subscription
    try {
      await billingService.processRefund(currentSub);
    } catch (refundErr) {
      logger.warn('Refund for plan change failed (non-blocking)', { error: refundErr.message }, req);
    }

    // Create new subscription on the target plan
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + newPlan.durationDays);

    const newSubscription = await Subscription.create({
      userId: req.user.userId,
      planId: newPlan._id,
      startDate,
      endDate,
      status: 'active',
      paymentStatus: 'paid', // Mock payment
    });

    // Create invoice for new subscription
    try {
      await billingService.createInvoice(newSubscription, newPlan);
    } catch (billingErr) {
      logger.warn('Invoice for plan change failed (non-blocking)', { error: billingErr.message }, req);
    }

    logger.info('Plan changed', {
      oldSubscriptionId: currentSub._id.toString(),
      newSubscriptionId: newSubscription._id.toString(),
      newPlan: newPlan.name,
    }, req);

    const populated = await Subscription.findById(newSubscription._id).populate('planId');
    res.json({ msg: 'Plan changed successfully', subscription: populated });
  } catch (err) {
    logger.error('ChangePlan error', { error: err.message }, req);
    res.status(500).json({ msg: 'Server error' });
  }
};

/**
 * Get all subscriptions (admin)
 * GET /api/admin/subscriptions
 * Supports query filters: ?status=active&planId=xxx
 */
exports.getAllSubscriptions = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.planId) filter.planId = req.query.planId;

    const subscriptions = await Subscription.find(filter)
      .populate('userId', 'name email')
      .populate('planId', 'name price durationDays')
      .sort({ createdAt: -1 });

    res.json(subscriptions);
  } catch (err) {
    logger.error('GetAllSubscriptions error', { error: err.message }, req);
    res.status(500).json({ msg: 'Server error' });
  }
};
