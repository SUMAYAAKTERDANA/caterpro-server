const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  manager: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  package: { type: mongoose.Schema.Types.ObjectId, ref: 'Package', required: true },
  packageName: { type: String, required: true },
  packageImage: { type: String, default: '' },
  pricePerPerson: { type: Number, required: true },
  guestCount: { type: Number, required: true, min: 1 },
  totalAmount: { type: Number, required: true },
  eventDate: { type: Date, required: true },
  eventLocation: { type: String, required: true },
  eventType: { type: String, default: 'Wedding' },
  specialInstructions: { type: String, default: '' },
  bookingStatus: { type: String, enum: ['Pending', 'Confirmed', 'Preparation', 'In Progress', 'Completed', 'Cancelled', 'Rejected'], default: 'Pending' },
  paymentStatus: { type: String, enum: ['Pending', 'Paid', 'Failed', 'Refunded'], default: 'Pending' },
  transactionId: { type: String, default: '' },
  paidAt: { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);