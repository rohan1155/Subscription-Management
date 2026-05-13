const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../utils/logger');

/**
 * Register a new user
 * POST /api/auth/register
 */
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ msg: 'Please provide name, email, and password' });
    }

    if (password.length < 6) {
      return res.status(400).json({ msg: 'Password must be at least 6 characters' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ msg: 'User with this email already exists' });
    }

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash: hash });

    logger.info('User registered', { userId: user._id.toString(), email }, req);
    res.status(201).json({ msg: 'Registered successfully', user });
  } catch (err) {
    logger.error('Register error', { error: err.message }, req);
    res.status(500).json({ msg: 'Server error' });
  }
};

/**
 * Login user and return JWT
 * POST /api/auth/login
 */
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ msg: 'Please provide email and password' });
    }

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ msg: 'Invalid credentials' });
    }

    // Need to access passwordHash directly since we exclude it from toJSON
    const rawUser = await User.findOne({ email }).lean();

    const isMatch = await bcrypt.compare(password, rawUser.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ msg: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: rawUser._id, role: rawUser.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    logger.info('User logged in', { userId: rawUser._id.toString(), role: rawUser.role }, req);

    res.status(200).json({
      msg: 'Login successful',
      token,
      user: {
        _id: rawUser._id,
        name: rawUser.name,
        email: rawUser.email,
        role: rawUser.role,
      },
    });
  } catch (err) {
    logger.error('Login error', { error: err.message }, req);
    res.status(500).json({ msg: 'Server error' });
  }
};

/**
 * Get current user profile
 * GET /api/auth/me
 */
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    logger.error('GetMe error', { error: err.message }, req);
    res.status(500).json({ msg: 'Server error' });
  }
};

/**
 * Refresh JWT token (Section 4.6).
 * Validates existing JWT (even if near-expiry) and issues a fresh one.
 * POST /api/auth/refresh
 */
exports.refreshToken = async (req, res) => {
  try {
    // req.user is already decoded by authMiddleware
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    const newToken = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    logger.info('Token refreshed', { userId: user._id.toString() }, req);

    res.json({
      msg: 'Token refreshed',
      token: newToken,
    });
  } catch (err) {
    logger.error('RefreshToken error', { error: err.message }, req);
    res.status(500).json({ msg: 'Server error' });
  }
};
