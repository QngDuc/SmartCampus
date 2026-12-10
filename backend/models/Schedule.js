const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema({
  subject: {
    type: String,
    required: true,
    trim: true,
  },

  room: {
    type: String,
    required: true,
    trim: true,
  },

  day: {
    type: String,
    default: '',
  },

  // Cấu trúc này khớp collection schedules của trang quản trị.
  className: { type: String, trim: true, default: '' },
  code: { type: String, trim: true, default: '' },
  lecturer: { type: String, trim: true, default: '' },
  dayOfWeek: { type: Number, min: 2, max: 8 },
  startDate: { type: String, trim: true, default: '' },
  endDate: { type: String, trim: true, default: '' },
  note: { type: String, trim: true, default: '' },

  startTime: {
    type: String,
    required: true,
  },

  endTime: {
    type: String,
    required: true,
  },

  reminder: {
    type: Boolean,
    default: false,
  },
});

module.exports = mongoose.model('Schedule', scheduleSchema);
