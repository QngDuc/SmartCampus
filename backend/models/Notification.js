const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    studentId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    dedupeKey: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['grade', 'event', 'system'],
      default: 'grade',
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 250,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    courseCode: {
      type: String,
      trim: true,
      default: '',
    },
    semester: {
      type: String,
      trim: true,
      default: '',
    },
    url: {
      type: String,
      trim: true,
      default: '',
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, dedupeKey: 1 }, { unique: true });
notificationSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
