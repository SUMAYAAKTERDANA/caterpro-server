const express = require('express');
const Package = require('../models/Package');
const { verifyToken, authorize } = require('../middleware/auth');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { search, category, minPrice, maxPrice, sort, page = 1, limit = 9, featured } = req.query;
    const query = { isVisible: true };

    if (search) query.name = { $regex: search, $options: 'i' };
    if (category) query.category = category;
    if (featured === 'true') query.isFeatured = true;
    if (minPrice || maxPrice) {
      query.pricePerPerson = {};
      if (minPrice) query.pricePerPerson.$gte = Number(minPrice);
      if (maxPrice) query.pricePerPerson.$lte = Number(maxPrice);
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { pricePerPerson: 1 };
    if (sort === 'price_desc') sortObj = { pricePerPerson: -1 };

    const skip = (Number(page) - 1) * Number(limit);
    const [packages, total] = await Promise.all([
      Package.find(query).populate('manager', 'name businessName email').sort(sortObj).skip(skip).limit(Number(limit)),
      Package.countDocuments(query)
    ]);

    res.json({ packages, total, page: Number(page), totalPages: Math.ceil(total / Number(limit)) });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/mine', verifyToken, authorize('manager', 'admin'), async (req, res) => {
  try {
    const packages = await Package.find({ manager: req.user._id }).sort({ createdAt: -1 });
    res.json(packages);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const pkg = await Package.findById(req.params.id).populate('manager', 'name businessName businessImage email phone address');
    if (!pkg) return res.status(404).json({ message: 'Package not found' });
    res.json(pkg);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', verifyToken, authorize('manager', 'admin'), async (req, res) => {
  try {
    const pkg = await Package.create({ ...req.body, manager: req.user._id });
    res.status(201).json(pkg);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.put('/:id', verifyToken, authorize('manager', 'admin'), async (req, res) => {
  try {
    const pkg = await Package.findById(req.params.id);
    if (!pkg) return res.status(404).json({ message: 'Not found' });
    if (req.user.role !== 'admin' && pkg.manager.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not your package' });

    Object.assign(pkg, req.body);
    await pkg.save();
    res.json(pkg);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.delete('/:id', verifyToken, authorize('manager', 'admin'), async (req, res) => {
  try {
    const pkg = await Package.findById(req.params.id);
    if (!pkg) return res.status(404).json({ message: 'Not found' });
    if (req.user.role !== 'admin' && pkg.manager.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not your package' });
    await pkg.deleteOne();
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;