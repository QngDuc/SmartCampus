const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    content: { type: String, required: true, maxlength: 20000 },
    category: { type: String, enum: ['general', 'academic', 'event', 'urgent'], default: 'general' },
    pinned: { type: Boolean, default: false },
    status: { type: String, enum: ['published', 'draft'], default: 'published' },
    authorName: { type: String, default: 'Ban quản trị' },
  },
  { timestamps: true },
);

announcementSchema.index({ pinned: -1, createdAt: -1 });

module.exports = mongoose.model('Announcement', announcementSchema);
