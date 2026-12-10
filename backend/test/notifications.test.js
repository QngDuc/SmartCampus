const assert = require('node:assert/strict');
const { test } = require('node:test');
const mongoose = require('mongoose');
const User = require('../models/User');
const Notification = require('../models/Notification');
const GradeSnapshot = require('../models/GradeSnapshot');
const {
  parseCourseGrades,
  buildGradeNotificationPayload,
  syncGradeNotificationsForStudent,
} = require('../utils/gradeNotifications');

test('parseCourseGrades and buildGradeNotificationPayload format real TTN scores accurately', () => {
  const tables = [
    {
      title: 'Năm học 2025-2026 - Kỳ 1',
      headers: ['Mã HP', 'Tên học phần', 'STC', 'ĐBP', 'Thi 1', 'Thi 2', 'Đ1', 'Đ2', 'ĐChữ'],
      rows: [
        ['TIN1023', 'Lập trình Web', '3', '8.5', '8.0', '', '8.2', '', 'B'],
        ['TIN1099', 'Thực tập tốt nghiệp', '4', '', '', '', '', '', ''],
      ],
    },
  ];

  const courses = parseCourseGrades(tables);
  assert.equal(courses.length, 2);
  assert.equal(courses[0].subject, 'Lập trình Web');
  assert.equal(courses[0].letter, 'B');
  assert.equal(courses[0].scores.process, '8.5');
  assert.equal(courses[0].scores.exam1, '8.0');
  assert.equal(courses[0].scores.total1, '8.2');

  const payload = buildGradeNotificationPayload(courses[0], true);
  assert.equal(payload.title, 'Điểm Lập trình Web đã được cập nhật');
  assert.match(payload.content, /8\.2 \(B\)/);
  assert.match(payload.content, /ĐBP: 8\.5/);
  assert.match(payload.content, /Thi 1: 8\.0/);
});

test('syncGradeNotificationsForStudent detects initial grades and subsequent real grade updates', async () => {
  const origReadyState = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
  Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

  const storedNotifs = [];
  let storedSnapshot = null;

  const origUserFindOne = User.findOne;
  const origSnapshotFindOne = GradeSnapshot.findOne;
  const origSnapshotUpdate = GradeSnapshot.findOneAndUpdate;
  const origNotifFindOne = Notification.findOne;
  const origNotifCreate = Notification.create;

  User.findOne = () => ({
    select: async () => ({
      _id: 'user-1',
      studentId: '23103047',
      status: 'active',
      isActive: true,
    }),
  });
  GradeSnapshot.findOne = async () => storedSnapshot;
  GradeSnapshot.findOneAndUpdate = async (_filter, update) => {
    storedSnapshot = { userId: 'user-1', ...update.$set };
    return storedSnapshot;
  };
  Notification.findOne = async ({ dedupeKey }) =>
    storedNotifs.find(item => item.dedupeKey === dedupeKey) || null;
  Notification.create = async (data) => {
    const doc = {
      _id: { toString: () => `notif-${storedNotifs.length + 1}` },
      createdAt: new Date(),
      ...data,
    };
    storedNotifs.push(doc);
    return doc;
  };

  try {
    const initialTables = [
      {
        title: '',
        headers: ['Năm học', 'Kỳ', 'Mã HP', 'Tên học phần', 'STC', 'ĐBP', 'Thi 1', 'Đ1', 'ĐChữ'],
        rows: [
          ['2025-2026', '1', 'TIN1023', 'Lập trình Web', '3', '8.5', '8.0', '8.2', 'B'],
          ['2025-2026', '1', 'TIN1044', 'Xử lý ảnh số', '3', '', '', '', ''],
        ],
      },
    ];

    const first = await syncGradeNotificationsForStudent('23103047', initialTables);
    assert.equal(first.isInitialSeed, true);
    assert.equal(first.created.length, 1);
    assert.equal(first.created[0].title, 'Điểm học phần Lập trình Web');
    assert.equal(first.created[0].isRead, false);

    // Re-syncing identical grades creates nothing
    const second = await syncGradeNotificationsForStudent('23103047', initialTables);
    assert.equal(second.isInitialSeed, false);
    assert.equal(second.created.length, 0);

    // Updating a course with newly released grade creates a new unread notification
    const updatedTables = [
      {
        title: '',
        headers: ['Năm học', 'Kỳ', 'Mã HP', 'Tên học phần', 'STC', 'ĐBP', 'Thi 1', 'Đ1', 'ĐChữ'],
        rows: [
          ['2025-2026', '1', 'TIN1023', 'Lập trình Web', '3', '8.5', '8.0', '8.2', 'B'],
          ['2025-2026', '1', 'TIN1044', 'Xử lý ảnh số', '3', '9.0', '8.5', '8.7', 'A'],
        ],
      },
    ];

    const third = await syncGradeNotificationsForStudent('23103047', updatedTables);
    assert.equal(third.isInitialSeed, false);
    assert.equal(third.created.length, 1);
    assert.equal(third.created[0].title, 'Điểm Xử lý ảnh số đã được cập nhật');
    assert.match(third.created[0].content, /8\.7 \(A\)/);
  } finally {
    User.findOne = origUserFindOne;
    GradeSnapshot.findOne = origSnapshotFindOne;
    GradeSnapshot.findOneAndUpdate = origSnapshotUpdate;
    Notification.findOne = origNotifFindOne;
    Notification.create = origNotifCreate;
    if (origReadyState) {
      Object.defineProperty(mongoose.connection, 'readyState', origReadyState);
    }
  }
});
