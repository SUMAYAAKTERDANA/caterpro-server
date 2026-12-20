const express = require('express');
const Stripe = require('stripe');
const Booking = require('../models/Booking');
const Transaction = require('../models/Transaction');
const { verifyToken, authorize } = require('../middleware/auth');
const router = express.Router();

const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

router.post('/create-intent/:bookingId', verifyToken, authorize('customer'), async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.bookingId);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.customer.toString() !== req.user._id.toString()) return res.status(403).json({ message: 'Forbidden' });
    if (booking.bookingStatus !== 'Completed') return res.status(400).json({ message: 'Payment available only after service completion' });
    if (booking.paymentStatus === 'Paid') return res.status(400).json({ message: 'Already paid' });

    const amount = Math.round(booking.totalAmount * 100);
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: 'bdt',
      metadata: { bookingId: booking._id.toString(), customerId: req.user._id.toString() }
    });

    res.json({ clientSecret: paymentIntent.client_secret, amount: booking.totalAmount });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/confirm', verifyToken, authorize('customer'), async (req, res) => {
  try {
    const { bookingId, paymentIntentId } = req.body;
    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ message: 'Not found' });
    if (booking.paymentStatus === 'Paid') return res.status(400).json({ message: 'Already paid' });

    const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (intent.status !== 'succeeded') return res.status(400).json({ message: 'Payment not succeeded' });

    booking.paymentStatus = 'Paid';
    booking.transactionId = intent.id;
    booking.paidAt = new Date();
    await booking.save();

    await Transaction.create({
      booking: booking._id,
      customer: booking.customer,
      manager: booking.manager,
      amount: booking.totalAmount,
      paymentMethod: 'Stripe',
      transactionId: intent.id,
      status: 'Success'
    });

    res.json({ message: 'Payment verified', booking });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/my', verifyToken, authorize('customer'), async (req, res) => {
  try {
    const txs = await Transaction.find({ customer: req.user._id }).sort({ createdAt: -1 });
    res.json(txs);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/manager', verifyToken, authorize('manager', 'admin'), async (req, res) => {
  try {
    const txs = await Transaction.find({ manager: req.user._id })
      .populate('customer', 'name email').populate('booking', 'packageName eventDate').sort({ createdAt: -1 });
    res.json(txs);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/all', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const txs = await Transaction.find()
      .populate('customer', 'name email').populate('manager', 'name businessName').populate('booking', 'packageName eventDate').sort({ createdAt: -1 });
    res.json(txs);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;