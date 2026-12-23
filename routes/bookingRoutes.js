const express = require('express');
const Booking = require('../models/Booking');
const Package = require('../models/Package');
const { verifyToken, authorize } = require('../middleware/auth');
const router = express.Router();

// Create booking (customer) — price calculated SERVER-SIDE
router.post('/', verifyToken, authorize('customer'), async (req, res) => {
  try {
    const { packageId, eventDate, eventLocation, eventType, guestCount, specialInstructions } = req.body;

    const pkg = await Package.findById(packageId);
    if (!pkg) return res.status(404).json({ message: 'Package not found' });
    if (!pkg.isVisible) return res.status(400).json({ message: 'Package not available' });
    if (!guestCount || guestCount < pkg.minGuests) {
      return res.status(400).json({ message: `Minimum ${pkg.minGuests} guests required` });
    }

    // 🔒 Total amount computed on server only
    const totalAmount = pkg.pricePerPerson * Number(guestCount);

    const booking = await Booking.create({
      customer: req.user._id,
      manager: pkg.manager,
      package: pkg._id,
      packageName: pkg.name,
      packageImage: pkg.image,
      pricePerPerson: pkg.pricePerPerson,
      guestCount: Number(guestCount),
      totalAmount,
      eventDate,
      eventLocation,
      eventType,
      specialInstructions
    });

    res.status(201).json(booking);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Customer's bookings
router.get('/my', verifyToken, authorize('customer'), async (req, res) => {
  try {
    const bookings = await Booking.find({ customer: req.user._id })
      .populate('manager', 'name businessName')
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Manager's bookings
router.get('/manager', verifyToken, authorize('manager', 'admin'), async (req, res) => {
  try {
    const bookings = await Booking.find({ manager: req.user._id })
      .populate('customer', 'name email phone')
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin all bookings
router.get('/all', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const { customerName, bookingStatus, paymentStatus, managerId } = req.query;
    const query = {};
    if (bookingStatus) query.bookingStatus = bookingStatus;
    if (paymentStatus) query.paymentStatus = paymentStatus;
    if (managerId) query.manager = managerId;

    let bookings = await Booking.find(query)
      .populate('customer', 'name email')
      .populate('manager', 'name businessName')
      .sort({ createdAt: -1 });

    if (customerName) {
      bookings = bookings.filter(b =>
        b.customer?.name?.toLowerCase().includes(customerName.toLowerCase()));
    }
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Single booking — validate ID first
router.get('/:id', verifyToken, async (req, res) => {
  try {
    if (!req.params.id || req.params.id === 'undefined' || req.params.id === 'null') {
      return res.status(400).json({ message: 'Invalid booking ID' });
    }

    const booking = await Booking.findById(req.params.id)
      .populate('customer', 'name email phone')
      .populate('manager', 'name businessName businessImage')
      .populate('package');
    if (!booking) return res.status(404).json({ message: 'Not found' });

    // Ownership check
    const uid = req.user._id.toString();
    if (req.user.role !== 'admin' &&
        booking.customer._id.toString() !== uid &&
        booking.manager._id.toString() !== uid) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Manager updates booking status
router.patch('/:id/status', verifyToken, authorize('manager', 'admin'), async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['Confirmed', 'Rejected', 'Preparation', 'In Progress', 'Completed'];
    if (!allowed.includes(status))
      return res.status(400).json({ message: 'Invalid status' });

    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Not found' });
    if (req.user.role !== 'admin' && booking.manager.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Forbidden' });

    booking.bookingStatus = status;
    await booking.save();
    res.json(booking);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Customer cancels pending booking
router.patch('/:id/cancel', verifyToken, authorize('customer'), async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Not found' });
    if (booking.customer.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Forbidden' });
    if (booking.bookingStatus !== 'Pending')
      return res.status(400).json({ message: 'Only pending bookings can be cancelled' });

    booking.bookingStatus = 'Cancelled';
    await booking.save();
    res.json(booking);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;