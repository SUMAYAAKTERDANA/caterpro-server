const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { verifyToken } = require('../middleware/auth');
const router = express.Router();

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000
};

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, image } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'All fields required' });
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashed, image, role: 'customer' });

    const token = signToken(user);
    res.cookie('token', token, cookieOptions);
    res.json({ user: { ...user.toObject(), password: undefined }, token });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });
    if (!user.password) return res.status(400).json({ message: 'Use Google login for this account' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: 'Invalid credentials' });
    if (!user.isActive) return res.status(403).json({ message: 'Account deactivated' });

    const token = signToken(user);
    res.cookie('token', token, cookieOptions);
    res.json({ user: { ...user.toObject(), password: undefined }, token });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/google', async (req, res) => {
  try {
    const { name, email, image } = req.body;
    let user = await User.findOne({ email });
    if (!user) user = await User.create({ name, email, image, role: 'customer' });

    const token = signToken(user);
    res.cookie('token', token, cookieOptions);
    res.json({ user, token });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/me', verifyToken, (req, res) => res.json({ user: req.user }));

router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logged out' });
});

module.exports = router;