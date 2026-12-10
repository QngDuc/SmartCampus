const jwt = require('jsonwebtoken');
const User = require('../models/User');

const BLOCKED_MESSAGE_ONLINE =
  'Tài khoản của bạn vừa bị khóa bởi quản trị viên. Vui lòng liên hệ bộ phận hỗ trợ để được giải quyết.';
const DELETED_MESSAGE =
  'Tài khoản của bạn đã bị xóa khỏi hệ thống. Vui lòng liên hệ bộ phận hỗ trợ.';

function isBlocked(user) {
  return user.status === 'blocked' || user.isActive === false;
}

async function requireAuth(req, res, next) {
  const authorization = req.get('authorization') || '';
  const token = authorization.startsWith('Bearer ')
    ? authorization.slice(7)
    : '';

  if (!token || !process.env.JWT_SECRET) {
    return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ.' });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Phiên đăng nhập đã hết hạn.' });
  }

  try {
    const user = await User.findById(payload.sub).select('status isActive studentId className');
    if (!user) {
      return res.status(401).json({ code: 'ACCOUNT_DELETED', message: DELETED_MESSAGE });
    }
    if (isBlocked(user)) {
      return res.status(403).json({ code: 'ACCOUNT_BLOCKED', message: BLOCKED_MESSAGE_ONLINE });
    }
    req.userId = payload.sub;
    req.userStudentId = user.studentId || '';
    req.userClassName = user.className || '';
    return next();
  } catch (error) {
    console.error('Không thể xác thực tài khoản:', error.message);
    return res.status(500).json({ message: 'Không thể xác thực lúc này.' });
  }
}

module.exports = {
  requireAuth,
  isBlocked,
  DELETED_MESSAGE,
};
