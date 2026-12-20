const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { verifyToken, authorize } = require('../middleware/auth');
const router = express.Router();

router.put('/profile', verifyToken, async (req, res) => {
  try {
    const allowed = ['name', 'image', 'phone', 'address', 'businessName', 'businessDescription', 'businessImage'];
    const updates = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true }).select('-password');
    res.json(user);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.get('/managers', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const managers = await User.find({ role: 'manager' }).select('-password').sort({ createdAt: -1 });
    res.json(managers);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/managers', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const { name, email, password, businessName } = req.body;
    if (await User.findOne({ email })) return res.status(400).json({ message: 'Email exists' });
    const hashed = await bcrypt.hash(password, 10);
    const manager = await User.create({ name, email, password: hashed, role: 'manager', businessName, isVerified: true });
    res.status(201).json({ ...manager.toObject(), password: undefined });
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.get('/customers', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const { search } = req.query;
    const query = { role: 'customer' };
    if (search) query.$or = [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }];
    const customers = await User.find(query).select('-password').sort({ createdAt: -1 });
    res.json(customers);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.patch('/:id/role', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const { role } = req.body;
    if (!['customer', 'manager', 'admin'].includes(role)) return res.status(400).json({ message: 'Invalid role' });
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('-password');
    res.json(user);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.patch('/:id/active', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const { isActive } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { isActive }, { new: true }).select('-password');
    res.json(user);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

module.exports = router;