const Plan = require('../models/Plan');
const logger = require('../utils/logger');

/**
 * Get all active plans (public)
 * GET /api/plans
 */
exports.getPlans = async (req, res) => {
  try {
    const plans = await Plan.find({ isActive: true }).sort({ price: 1 });
    res.json(plans);
  } catch (err) {
    logger.error('GetPlans error', { error: err.message }, req);
    res.status(500).json({ msg: 'Server error' });
  }
};

/**
 * Get all plans including inactive (admin)
 * GET /api/plans/all
 */
exports.getAllPlans = async (req, res) => {
  try {
    const plans = await Plan.find().sort({ createdAt: -1 });
    res.json(plans);
  } catch (err) {
    logger.error('GetAllPlans error', { error: err.message }, req);
    res.status(500).json({ msg: 'Server error' });
  }
};

/**
 * Create a new plan (admin)
 * POST /api/plans
 */
exports.createPlan = async (req, res) => {
  try {
    const { name, description, price, durationDays, features } = req.body;

    if (!name || !description || price == null || !durationDays) {
      return res.status(400).json({ msg: 'Please provide name, description, price, and durationDays' });
    }

    const plan = await Plan.create({
      name,
      description,
      price,
      durationDays,
      features: features || [],
      createdBy: req.user.userId,
    });

    logger.info('Plan created', { planId: plan._id.toString(), name: plan.name }, req);
    res.status(201).json(plan);
  } catch (err) {
    logger.error('CreatePlan error', { error: err.message }, req);
    res.status(500).json({ msg: 'Server error' });
  }
};

/**
 * Update a plan (admin)
 * PUT /api/plans/:id
 */
exports.updatePlan = async (req, res) => {
  try {
    const { name, description, price, durationDays, features, isActive } = req.body;

    const plan = await Plan.findByIdAndUpdate(
      req.params.id,
      { name, description, price, durationDays, features, isActive },
      { new: true, runValidators: true }
    );

    if (!plan) {
      return res.status(404).json({ msg: 'Plan not found' });
    }

    logger.info('Plan updated', { planId: plan._id.toString(), name: plan.name }, req);
    res.json(plan);
  } catch (err) {
    logger.error('UpdatePlan error', { error: err.message }, req);
    res.status(500).json({ msg: 'Server error' });
  }
};

/**
 * Soft-delete a plan (admin) — sets isActive to false
 * DELETE /api/plans/:id
 */
exports.deletePlan = async (req, res) => {
  try {
    const plan = await Plan.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!plan) {
      return res.status(404).json({ msg: 'Plan not found' });
    }

    logger.info('Plan deactivated', { planId: plan._id.toString(), name: plan.name }, req);
    res.json({ msg: 'Plan deactivated successfully', plan });
  } catch (err) {
    logger.error('DeletePlan error', { error: err.message }, req);
    res.status(500).json({ msg: 'Server error' });
  }
};
