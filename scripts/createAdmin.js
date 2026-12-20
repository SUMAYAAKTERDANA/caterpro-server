const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const User = require('../models/User');

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const email = 'admin@caterpro.com';
    const password = 'Admin@123';

    const existing = await User.findOne({ email });
    if (existing) {
      console.log('⚠️ Admin already exists:', email);
      await mongoose.disconnect();
      return;
    }

    const hashed = await bcrypt.hash(password, 10);
    await User.create({
      name: 'Super Admin',
      email,
      password: hashed,
      role: 'admin',
      isActive: true,
      isVerified: true
    });

    console.log('✅ Admin created!');
    console.log('📧 Email:', email);
    console.log('🔑 Password:', password);
    await mongoose.disconnect();
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
};

createAdmin();