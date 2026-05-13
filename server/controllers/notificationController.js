const Notification = require('../models/Notification');
const logger = require('../utils/logger');

/**
 * Get logged-in user's notifications
 * GET /api/notifications/my
 */
exports.getMyNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.user.userId })
      .populate('subscriptionId')
      .sort({ sentAt: -1 })
      .limit(50);

    res.json(notifications);
  } catch (err) {
    logger.error('GetMyNotifications error', { error: err.message }, req);
    res.status(500).json({ msg: 'Server error' });
  }
};

/**
 * Mark a notification as read
 * PUT /api/notifications/:id/read
 */
exports.markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!notification) {
      return res.status(404).json({ msg: 'Notification not found' });
    }

    notification.isRead = true;
    await notification.save();

    res.json({ msg: 'Notification marked as read', notification });
  } catch (err) {
    logger.error('MarkAsRead error', { error: err.message }, req);
    res.status(500).json({ msg: 'Server error' });
  }
};
