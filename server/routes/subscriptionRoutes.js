const express = require('express');
const router = express.Router();
const subscriptionController = require('../controllers/subscriptionController');
const authMiddleware = require('../middleware/authMiddleware');
const { validate, subscribeSchema, changePlanSchema } = require('../middleware/validate');

// User routes — all protected, with Joi validation (Section 4.7)
router.get('/my', authMiddleware, subscriptionController.getMySubscriptions);
router.post('/', authMiddleware, validate(subscribeSchema), subscriptionController.subscribe);
router.put('/change-plan', authMiddleware, validate(changePlanSchema), subscriptionController.changePlan);
router.put('/:id/cancel', authMiddleware, subscriptionController.cancelSubscription);

module.exports = router;
