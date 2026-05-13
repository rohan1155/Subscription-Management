const User = require('../models/User');
const Subscription = require('../models/Subscription');
const logger = require('../utils/logger');

/**
 * Get admin analytics data
 * GET /api/admin/analytics
 */
exports.getAnalytics = async (req, res) => {
  try {
    const now = new Date();
    const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    // Total registered users
    const totalUsers = await User.countDocuments({ role: 'user' });

    // Active subscriptions count
    const activeSubscriptions = await Subscription.countDocuments({ status: 'active' });

    // Subscriptions expiring within 7 days
    const expiringThisWeek = await Subscription.countDocuments({
      status: 'active',
      endDate: { $lte: sevenDaysFromNow, $gte: now },
    });

    // Monthly revenue (sum of prices of active subscriptions)
    const revenueResult = await Subscription.aggregate([
      { $match: { status: 'active' } },
      {
        $lookup: {
          from: 'plans',
          localField: 'planId',
          foreignField: '_id',
          as: 'plan',
        },
      },
      { $unwind: '$plan' },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$plan.price' },
        },
      },
    ]);

    const monthlyRevenue = revenueResult.length > 0 ? revenueResult[0].totalRevenue : 0;

    // Monthly enrollment trends (last 6 months)
    const sixMonthsAgo = new Date(now);
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const enrollmentTrends = await Subscription.aggregate([
      {
        $match: {
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Format enrollment trends into readable array
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const formattedTrends = enrollmentTrends.map(item => ({
      month: `${months[item._id.month - 1]} ${item._id.year}`,
      count: item.count,
    }));

    // Subscription status distribution
    const statusDistribution = await Subscription.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    logger.info('Analytics data fetched', { totalUsers, activeSubscriptions }, req);

    res.json({
      totalUsers,
      activeSubscriptions,
      expiringThisWeek,
      monthlyRevenue,
      enrollmentTrends: formattedTrends,
      statusDistribution,
    });
  } catch (err) {
    logger.error('GetAnalytics error', { error: err.message }, req);
    res.status(500).json({ msg: 'Server error' });
  }
};

/**
 * Get all users (admin)
 * GET /api/admin/users
 */
exports.getUsers = async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    logger.error('GetUsers error', { error: err.message }, req);
    res.status(500).json({ msg: 'Server error' });
  }
};
