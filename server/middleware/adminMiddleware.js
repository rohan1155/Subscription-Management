/**
 * Admin authorization middleware
 * Must be used AFTER authMiddleware.
 * Checks if the authenticated user has the 'admin' role.
 */
const adminMiddleware = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ msg: 'Access denied. Admin privileges required.' });
  }
  next();
};

module.exports = adminMiddleware;
