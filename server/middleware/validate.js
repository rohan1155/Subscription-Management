const Joi = require('joi');

/**
 * Joi Schema Validation Middleware (Section 4.7).
 *
 * Input validation is applied at the route layer using a schema validation
 * library, so malformed requests are rejected before they can reach any
 * business logic.
 */

// --- Schemas ---

const registerSchema = Joi.object({
  name: Joi.string().max(100).required().messages({
    'string.empty': 'Name is required',
    'string.max': 'Name cannot exceed 100 characters',
  }),
  email: Joi.string().email().required().messages({
    'string.empty': 'Email is required',
    'string.email': 'Please provide a valid email address',
  }),
  password: Joi.string().min(6).required().messages({
    'string.empty': 'Password is required',
    'string.min': 'Password must be at least 6 characters',
  }),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.empty': 'Email is required',
    'string.email': 'Please provide a valid email address',
  }),
  password: Joi.string().required().messages({
    'string.empty': 'Password is required',
  }),
});

const createPlanSchema = Joi.object({
  name: Joi.string().max(100).required(),
  description: Joi.string().required(),
  price: Joi.number().min(0).required(),
  durationDays: Joi.number().integer().min(1).required(),
  features: Joi.array().items(Joi.string()).optional(),
});

const updatePlanSchema = Joi.object({
  name: Joi.string().max(100).optional(),
  description: Joi.string().optional(),
  price: Joi.number().min(0).optional(),
  durationDays: Joi.number().integer().min(1).optional(),
  features: Joi.array().items(Joi.string()).optional(),
  isActive: Joi.boolean().optional(),
}).min(1);

const subscribeSchema = Joi.object({
  planId: Joi.string().required().messages({
    'string.empty': 'Plan ID is required',
  }),
});

const changePlanSchema = Joi.object({
  planId: Joi.string().required().messages({
    'string.empty': 'Plan ID is required',
  }),
});

// --- Middleware factory ---

/**
 * Returns Express middleware that validates req.body against the given Joi schema.
 * Rejects with 400 and a readable error message on validation failure.
 */
function validate(schema) {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: true, stripUnknown: true });
    if (error) {
      return res.status(400).json({ msg: error.details[0].message });
    }
    next();
  };
}

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  createPlanSchema,
  updatePlanSchema,
  subscribeSchema,
  changePlanSchema,
};
