const express = require('express');
const Schedule = require('../models/Schedule');
const { requireAuth } = require('../middleware/requireAuth');

const router = express.Router();
const DAY_NAMES = { 2: 'Thứ 2', 3: 'Thứ 3', 4: 'Thứ 4', 5: 'Thứ 5', 6: 'Thứ 6', 7: 'Thứ 7', 8: 'CN' };

router.get('/schedules', requireAuth, async (req, res) => {
  const className = String(req.userClassName || '').trim();
  if (!className) return res.status(422).json({ message: 'Tài khoản chưa được gán lớp học.' });

  try {
    const schedules = await Schedule.find({ className }).sort({ dayOfWeek: 1, startTime: 1 }).lean();
    const items = schedules
      .filter(item => item.dayOfWeek >= 2 && item.dayOfWeek <= 8)
      .map(item => ({
        id: String(item._id),
        source: 'admin',
        recurringDay: item.dayOfWeek,
        startDate: item.startDate || '',
        endDate: item.endDate || '',
        day: DAY_NAMES[item.dayOfWeek],
        date: '',
        session: `${item.startTime} - ${item.endTime}`,
        period: '',
        subject: item.subject,
        teacher: item.lecturer || '',
        room: item.room || '',
        weekStart: '',
        weekEnd: '',
      }));

    res.set('Cache-Control', 'no-store');
    return res.json({ className, schedules: items });
  } catch (error) {
    console.error('Lỗi tải lịch học do quản trị viên đăng:', error.message);
    return res.status(500).json({ message: 'Không thể tải lịch học lúc này.' });
  }
});

module.exports = router;
