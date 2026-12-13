const { Schema, model } = require('mongoose');

const attendeeSchema = new Schema({
  name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 60 },
  email: {
    type: String,
    required: [true, 'Email is required'],
    trim: true,
    lowercase: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email']
  }
});

const eventSchema = new Schema({
  title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 100 },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  location: { type: String, required: [true, 'Location is required'], trim: true, maxlength: 100 },
  date: { type: Date, required: [true, 'Date is required'] },
  capacity: {
    type: Number,
    required: [true, 'Capacity is required'],
    min: [1, 'Capacity must be at least 1'],
    max: [10000, 'Capacity cannot exceed 10000'],
    validate: { validator: Number.isInteger, message: 'Capacity must be a whole number' }
  },
  attendees: [attendeeSchema]
}, { timestamps: true });

module.exports = model('Event', eventSchema);
