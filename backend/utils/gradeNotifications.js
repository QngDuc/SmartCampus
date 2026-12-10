const mongoose = require('mongoose');
const User = require('../models/User');
const Notification = require('../models/Notification');
const GradeSnapshot = require('../models/GradeSnapshot');
const { isBlocked } = require('../middleware/requireAuth');

function normalizeHeader(value) {
  return String(value || '')
    .toLocaleLowerCase('vi')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

function readLetter(value) {
  const normalized = String(value || '').trim().toUpperCase();
  return normalized && /^[ABCDFP]$/.test(normalized) ? normalized : null;
}

function readCredits(value) {
  if (!value) return null;
  const match = String(value).replace(',', '.').match(/\d+(?:\.\d+)?/);
  if (!match) return null;
  const credits = Number(match[0]);
  return Number.isFinite(credits) && credits > 0 ? credits : null;
}

function readScore(value) {
  if (!value) return null;
  const match = String(value).trim().replace(',', '.').match(/^\d+(?:\.\d+)?$/);
  if (!match) return null;
  const score = Number(match[0]);
  return Number.isFinite(score) && score >= 0 && score <= 10 ? score : null;
}

function letterFromScore(score) {
  if (score === null) return null;
  const rounded = Math.round(score * 10) / 10;
  if (rounded >= 8.5) return 'A';
  if (rounded >= 7.0) return 'B';
  if (rounded >= 5.5) return 'C';
  if (rounded >= 4.0) return 'D';
  return 'F';
}

function parseCourseGrades(tables) {
  if (!Array.isArray(tables)) return [];

  return tables.flatMap((table, tableIndex) => {
    const rawHeaders = Array.isArray(table.headers) ? table.headers : [];
    const rawRows = Array.isArray(table.rows) ? table.rows : [];
    const headers = rawHeaders.map(normalizeHeader);

    const subjectIndex = headers.findIndex(header => /ten.*(?:hoc phan|mon)|mon hoc/i.test(header));
    const codeIndex = headers.findIndex(header => /ma hoc phan|ma hp|ma mon/i.test(header));
    const creditIndex = headers.findIndex(header => /tin chi|so tc|stc|^tc$|^tchi$/i.test(header));
    const gradeIndexes = headers
      .map((header, index) =>
        !/ghi chu/.test(header) && /diem|xep loai|grade|letter|^d?chu$/i.test(header.trim()) ? index : -1)
      .filter(index => index >= 0);

    const isFeeTable = creditIndex < 0 && gradeIndexes.length === 0
      && headers.some(header => /so tien|tinh trang|phai nop|da nop|con no|mien giam/.test(header));
    if (isFeeTable) return [];

    const yearIndex = headers.findIndex(header => /^nam hoc$/.test(header.trim()));
    const termIndex = headers.findIndex(header => /^(ky|hoc ky)$/.test(header.trim()));
    const scoreIndex = headers.findIndex(header =>
      /\bhe\s*10\b|tong ket|^diem tk|^tk\b|diem hp|diem hoc phan|diem so/i.test(header));

    const findCol = (pattern) => headers.findIndex(header => pattern.test(header.trim()));
    const dbpIndex = findCol(/^dbp$/);
    const thi1Index = findCol(/^thi\s*1$/);
    const thi2Index = findCol(/^thi\s*2$/);
    const d1Index = findCol(/^d\s*1$/);
    const d2Index = findCol(/^d\s*2$/);
    const scoreColumns = [dbpIndex, thi1Index, thi2Index, d1Index, d2Index];

    return rawRows.flatMap((row, rowIndex) => {
      if (!Array.isArray(row)) return [];
      const fallbackSubjectIndex = row.findIndex((value, index) =>
        String(value || '').trim()
        && index !== codeIndex
        && index !== creditIndex
        && !gradeIndexes.includes(index)
        && !scoreColumns.includes(index)
        && !/^\d+(?:[,.]\d+)?$/.test(String(value).trim())
      );
      const resolvedSubjectIndex = subjectIndex >= 0 ? subjectIndex : fallbackSubjectIndex;
      const subject = String(row[resolvedSubjectIndex] || '').trim() || String(row[codeIndex] || '').trim();
      if (!subject) return [];

      const gradeIndex = gradeIndexes.find(index => readLetter(row[index]) !== null) ?? -1;
      let letter = gradeIndex >= 0 ? readLetter(row[gradeIndex]) : null;

      if (!letter && scoreIndex >= 0) {
        letter = letterFromScore(readScore(row[scoreIndex]));
      }
      if (!letter && (d2Index >= 0 || d1Index >= 0)) {
        const numeric = readScore(row[d2Index]) ?? readScore(row[d1Index]);
        letter = letterFromScore(numeric);
      }
      if (!letter && gradeIndexes.length === 0 && scoreIndex < 0) {
        const cell = row.find((value, index) =>
          index !== resolvedSubjectIndex && index !== codeIndex && index !== creditIndex && readLetter(value) !== null);
        letter = readLetter(cell);
      }

      const cell = (index) => (index >= 0 ? String(row[index] || '').trim() : '');
      const year = cell(yearIndex);
      const term = cell(termIndex);
      const semester = String(table.title || '').trim()
        || [year ? `Năm học ${year}` : '', term ? `Kỳ ${term}` : ''].filter(Boolean).join(' - ');

      return [{
        id: `${tableIndex}-${rowIndex}`,
        code: cell(codeIndex),
        subject,
        semester,
        year,
        term,
        credits: readCredits(row[creditIndex]),
        letter,
        scores: {
          process: cell(dbpIndex),
          exam1: cell(thi1Index),
          exam2: cell(thi2Index),
          total1: cell(d1Index),
          total2: cell(d2Index),
        },
      }];
    });
  });
}

function buildCourseKey(course) {
  const codeOrName = (course.code || normalizeHeader(course.subject)).trim().toUpperCase();
  const period = [course.year || '', course.term || ''].join('|');
  return `${codeOrName}|${period || normalizeHeader(course.semester)}`;
}

function buildScoreSignature(course) {
  const s = course.scores || {};
  return [
    course.letter || '',
    s.process || '',
    s.exam1 || '',
    s.exam2 || '',
    s.total1 || '',
    s.total2 || '',
  ].join('|');
}

function hasAnyGrade(course) {
  const s = course.scores || {};
  return Boolean(
    course.letter ||
    s.total2 ||
    s.total1 ||
    s.exam2 ||
    s.exam1 ||
    s.process
  );
}

function buildGradeNotificationPayload(course, isUpdate) {
  const s = course.scores || {};
  const finalScore = s.total2 || s.total1;
  const parts = [];

  if (finalScore && course.letter) {
    parts.push(`Điểm tổng kết: ${finalScore} (${course.letter})`);
  } else if (course.letter) {
    parts.push(`Kết quả: Điểm ${course.letter}`);
  } else if (finalScore) {
    parts.push(`Điểm tổng kết: ${finalScore}`);
  }

  if (s.process) parts.push(`ĐBP: ${s.process}`);
  if (s.exam1) parts.push(`Thi 1: ${s.exam1}`);
  if (s.exam2) parts.push(`Thi 2: ${s.exam2}`);
  if (course.semester) parts.push(course.semester);

  const courseKey = buildCourseKey(course);
  const signature = buildScoreSignature(course);

  return {
    dedupeKey: `grade:${courseKey}:${signature}`,
    type: 'grade',
    title: isUpdate
      ? `Điểm ${course.subject} đã được cập nhật`
      : `Điểm học phần ${course.subject}`,
    content: parts.join(' · ') || 'Đã có kết quả học phần trên cổng thông tin trường.',
    courseCode: course.code || '',
    semester: course.semester || '',
    url: '',
  };
}

function pickInitialCourses(courses, limit = 5) {
  const graded = courses.filter(hasAnyGrade);
  if (!graded.length) return [];

  const withSortKey = graded.map((course, index) => ({
    course,
    index,
    sortKey: (parseInt(course.year, 10) || 0) * 10 + (parseInt(course.term, 10) || 0),
  }));
  const maxSortKey = Math.max(...withSortKey.map(item => item.sortKey));
  const latestSemester = withSortKey
    .filter(item => item.sortKey === maxSortKey)
    .map(item => item.course);

  const pool = latestSemester.length ? latestSemester : graded;
  return pool.slice(-limit).reverse();
}

function serializeNotification(doc) {
  return {
    id: doc._id.toString(),
    dedupeKey: doc.dedupeKey,
    type: doc.type,
    title: doc.title,
    content: doc.content,
    courseCode: doc.courseCode || '',
    semester: doc.semester || '',
    url: doc.url || '',
    isRead: Boolean(doc.isRead),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
  };
}

async function syncGradeNotificationsForStudent(studentId, tables) {
  if (mongoose.connection.readyState !== 1) {
    return { created: [], isInitialSeed: false };
  }

  const user = await User.findOne({ studentId }).select('_id studentId status isActive');
  if (!user || isBlocked(user)) {
    return { created: [], isInitialSeed: false };
  }

  const courses = parseCourseGrades(tables);
  const nextMap = {};
  for (const course of courses) {
    const key = buildCourseKey(course);
    nextMap[key] = {
      code: course.code,
      subject: course.subject,
      semester: course.semester,
      year: course.year,
      term: course.term,
      letter: course.letter,
      scores: course.scores,
      signature: buildScoreSignature(course),
    };
  }

  const snapshot = await GradeSnapshot.findOne({ userId: user._id });
  const isInitialSeed = !snapshot;
  const prevMap = snapshot?.courses || {};

  const targetCourses = isInitialSeed
    ? pickInitialCourses(courses, 5)
    : courses.filter(course => {
        if (!hasAnyGrade(course)) return false;
        const key = buildCourseKey(course);
        const prev = prevMap[key];
        return !prev || prev.signature !== buildScoreSignature(course);
      });

  const created = [];
  for (const course of targetCourses) {
    const payload = buildGradeNotificationPayload(course, !isInitialSeed);
    try {
      const existing = await Notification.findOne({
        userId: user._id,
        dedupeKey: payload.dedupeKey,
      });
      if (!existing) {
        const doc = await Notification.create({
          userId: user._id,
          studentId: user.studentId,
          ...payload,
          isRead: false,
        });
        created.push(serializeNotification(doc));
      }
    } catch (error) {
      if (error.code !== 11000) {
        console.error('Lỗi tạo thông báo điểm:', error.message);
      }
    }
  }

  await GradeSnapshot.findOneAndUpdate(
    { userId: user._id },
    {
      $set: {
        studentId: user.studentId,
        courses: nextMap,
        lastSyncedAt: new Date(),
      },
    },
    { upsert: true, new: true }
  );

  return { created, isInitialSeed };
}

module.exports = {
  parseCourseGrades,
  buildCourseKey,
  buildScoreSignature,
  hasAnyGrade,
  buildGradeNotificationPayload,
  syncGradeNotificationsForStudent,
  serializeNotification,
};
