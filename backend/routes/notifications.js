const express = require('express');
const mongoose = require('mongoose');
const cheerio = require('cheerio');
const Announcement = require('../models/Announcement');
const Notification = require('../models/Notification');
const { requireAuth } = require('../middleware/requireAuth');
const {
  syncGradeNotificationsForStudent,
  serializeNotification,
} = require('../utils/gradeNotifications');

const router = express.Router();

// Bài viết được tạo từ web admin nằm cùng collection MongoDB `announcements`.
router.get('/admin-announcements', requireAuth, async (req, res) => {
  try {
    const announcements = await Announcement.find({ status: 'published' })
      .sort({ pinned: -1, createdAt: -1 })
      .limit(100)
      .select('title content category authorName pinned createdAt')
      .lean();

    res.set('Cache-Control', 'no-store');
    return res.json({
      announcements: announcements.map(item => {
        const html = String(item.content || '').replace(/<\/(?:p|div|li|h[1-6])>/gi, ' ');
        return {
          id: String(item._id),
          title: item.title,
          content: cheerio.load(html).text().replace(/\s+/g, ' ').trim(),
          category: item.category,
          authorName: item.authorName,
          pinned: Boolean(item.pinned),
          createdAt: item.createdAt,
        };
      }),
    });
  } catch (error) {
    console.error('Lỗi tải thông báo từ trang quản trị:', error.message);
    return res.status(500).json({ message: 'Không thể tải thông báo từ trang quản trị.' });
  }
});

function isDbReady() {
  return mongoose.connection.readyState === 1;
}

router.get('/', requireAuth, async (req, res) => {
  if (!isDbReady()) {
    return res.json({ notifications: [], unreadCount: 0 });
  }

  try {
    const docs = await Notification.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .limit(50);
    const notifications = docs.map(serializeNotification);
    const unreadCount = notifications.filter(item => !item.isRead).length;
    res.set('Cache-Control', 'no-store');
    return res.json({ notifications, unreadCount });
  } catch (error) {
    console.error('Lỗi tải danh sách thông báo:', error.message);
    return res.status(500).json({ message: 'Không thể tải thông báo lúc này.' });
  }
});

router.post('/sync-grades', requireAuth, async (req, res) => {
  const tables = req.body?.tables;
  if (!Array.isArray(tables)) {
    return res.status(400).json({ message: 'Thiếu dữ liệu bảng điểm hợp lệ.' });
  }
  if (!req.userStudentId) {
    return res.status(400).json({ message: 'Tài khoản chưa có mã sinh viên.' });
  }

  try {
    const result = await syncGradeNotificationsForStudent(req.userStudentId, tables);
    return res.json(result);
  } catch (error) {
    console.error('Lỗi đồng bộ thông báo điểm:', error.message);
    return res.status(500).json({ message: 'Không thể đồng bộ thông báo điểm.' });
  }
});

router.post('/read', requireAuth, async (req, res) => {
  if (!isDbReady()) {
    return res.json({ ok: true });
  }

  const { id, dedupeKey, type, title, content, courseCode, semester, url } = req.body || {};
  const now = new Date();

  try {
    let doc = null;
    if (typeof id === 'string' && mongoose.Types.ObjectId.isValid(id)) {
      doc = await Notification.findOneAndUpdate(
        { _id: id, userId: req.userId },
        { $set: { isRead: true, readAt: now } },
        { new: true }
      );
    }

    if (!doc && typeof dedupeKey === 'string' && dedupeKey.trim()) {
      const cleanKey = dedupeKey.trim();
      doc = await Notification.findOneAndUpdate(
        { userId: req.userId, dedupeKey: cleanKey },
        {
          $set: { isRead: true, readAt: now },
          $setOnInsert: {
            userId: req.userId,
            studentId: req.userStudentId || '',
            dedupeKey: cleanKey,
            type: ['grade', 'event', 'system'].includes(type) ? type : 'event',
            title: String(title || 'Thông báo').slice(0, 250),
            content: String(content || title || 'Thông báo từ nhà trường').slice(0, 1000),
            courseCode: String(courseCode || ''),
            semester: String(semester || ''),
            url: String(url || ''),
          },
        },
        { upsert: true, new: true }
      );
    }

    return res.json({
      ok: true,
      notification: doc ? serializeNotification(doc) : null,
    });
  } catch (error) {
    console.error('Lỗi đánh dấu đã đọc thông báo:', error.message);
    return res.status(500).json({ message: 'Không thể cập nhật trạng thái đã đọc.' });
  }
});

router.patch('/read-all', requireAuth, async (req, res) => {
  if (!isDbReady()) {
    return res.json({ ok: true });
  }

  const now = new Date();
  const items = Array.isArray(req.body?.items) ? req.body.items : [];

  try {
    await Notification.updateMany(
      { userId: req.userId, isRead: false },
      { $set: { isRead: true, readAt: now } }
    );

    for (const item of items.slice(0, 50)) {
      const cleanKey = typeof item?.dedupeKey === 'string' ? item.dedupeKey.trim() : '';
      if (!cleanKey) continue;
      await Notification.findOneAndUpdate(
        { userId: req.userId, dedupeKey: cleanKey },
        {
          $set: { isRead: true, readAt: now },
          $setOnInsert: {
            userId: req.userId,
            studentId: req.userStudentId || '',
            dedupeKey: cleanKey,
            type: ['grade', 'event', 'system'].includes(item.type) ? item.type : 'event',
            title: String(item.title || 'Thông báo').slice(0, 250),
            content: String(item.content || item.title || 'Thông báo từ nhà trường').slice(0, 1000),
            courseCode: String(item.courseCode || ''),
            semester: String(item.semester || ''),
            url: String(item.url || ''),
          },
        },
        { upsert: true }
      );
    }

    return res.json({ ok: true });
  } catch (error) {
    console.error('Lỗi đánh dấu tất cả đã đọc:', error.message);
    return res.status(500).json({ message: 'Không thể cập nhật trạng thái đã đọc.' });
  }
});

router.patch('/:id/read', requireAuth, async (req, res) => {
  if (!isDbReady()) {
    return res.json({ ok: true });
  }
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: 'Mã thông báo không hợp lệ.' });
  }

  try {
    const doc = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: { isRead: true, readAt: new Date() } },
      { new: true }
    );
    if (!doc) {
      return res.status(404).json({ message: 'Không tìm thấy thông báo.' });
    }
    return res.json({ ok: true, notification: serializeNotification(doc) });
  } catch (error) {
    console.error('Lỗi đánh dấu đã đọc:', error.message);
    return res.status(500).json({ message: 'Không thể cập nhật trạng thái đã đọc.' });
  }
});

module.exports = router;
