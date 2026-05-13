const express = require('express');
const router = express.Router();
const planController = require('../controllers/planController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');
const { validate, createPlanSchema, updatePlanSchema } = require('../middleware/validate');

// Public — get active plans
router.get('/', planController.getPlans);

// Admin routes — with Joi validation (Section 4.7)
router.get('/all', authMiddleware, adminMiddleware, planController.getAllPlans);
router.post('/', authMiddleware, adminMiddleware, validate(createPlanSchema), planController.createPlan);
router.put('/:id', authMiddleware, adminMiddleware, validate(updatePlanSchema), planController.updatePlan);
router.delete('/:id', authMiddleware, adminMiddleware, planController.deletePlan);

module.exports = router;
