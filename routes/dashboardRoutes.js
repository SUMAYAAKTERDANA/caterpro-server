const express = require('express');
const Booking = require('../models/Booking');
const Package = require('../models/Package');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { verifyToken, authorize } = require('../middleware/auth');
const router = express.Router();

router.get('/customer', verifyToken, authorize('customer'), async (req, res) => {
  try {
    const bookings = await Booking.find({ customer: req.user._id }).sort({ createdAt: -1 }).limit(5);
    const stats = await Booking.aggregate([
      { $match: { customer: req.user._id } },
      { $group: {
        _id: null,
        totalBookings: { $sum: 1 },
        pending: { $sum: { $cond: [{ $eq: ['$bookingStatus', 'Pending'] }, 1, 0] } },
        confirmed: { $sum: { $cond: [{ $eq: ['$bookingStatus', 'Confirmed'] }, 1, 0] } },
        completed: { $sum: { $cond: [{ $eq: ['$bookingStatus', 'Completed'] }, 1, 0] } },
        totalPaid: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$totalAmount', 0] } }
      }}
    ]);
    res.json({ recentBookings: bookings, stats: stats[0] || { totalBookings: 0, pending: 0, confirmed: 0, completed: 0, totalPaid: 0 } });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/manager', verifyToken, authorize('manager', 'admin'), async (req, res) => {
  try {
    const packages = await Package.find({ manager: req.user._id }).sort({ createdAt: -1 }).limit(5);
    const stats = await Booking.aggregate([
      { $match: { manager: req.user._id } },
      { $group: {
        _id: null,
        totalBookings: { $sum: 1 },
        confirmed: { $sum: { $cond: [{ $eq: ['$bookingStatus', 'Confirmed'] }, 1, 0] } },
        completed: { $sum: { $cond: [{ $eq: ['$bookingStatus', 'Completed'] }, 1, 0] } },
        totalRevenue: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$totalAmount', 0] } },
        awaitingPayment: { $sum: { $cond: [{ $and: [{ $eq: ['$bookingStatus', 'Completed'] }, { $eq: ['$paymentStatus', 'Pending'] }] }, 1, 0] } }
      }}
    ]);
    const txCount = await Transaction.countDocuments({ manager: req.user._id, status: 'Success' });
    const totalPackages = await Package.countDocuments({ manager: req.user._id });
    res.json({
      packages, totalPackages, txCount,
      stats: stats[0] || { totalBookings: 0, confirmed: 0, completed: 0, totalRevenue: 0, awaitingPayment: 0 }
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/admin', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const [customers, managers, packages, totalBookings, completedEvents, revenue] = await Promise.all([
      User.countDocuments({ role: 'customer' }),
      User.countDocuments({ role: 'manager' }),
      Package.countDocuments(),
      Booking.countDocuments(),
      Booking.countDocuments({ bookingStatus: 'Completed' }),
      Transaction.aggregate([{ $match: { status: 'Success' } }, { $group: { _id: null, total: { $sum: '$amount' } } }])
    ]);
    res.json({
      customers, managers, packages, totalBookings, completedEvents,
      totalRevenue: revenue[0]?.total || 0
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;