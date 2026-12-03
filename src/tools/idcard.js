// idcard.js — tool: idcard_validate (Chinese ID card validation)
import { z } from 'zod';

const WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
const CHECK_CODES = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2'];
const MIN_YEAR = 1800;

const pad = n => String(n).padStart(2, '0');
const formatDate = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;

// A date is real only if JS gives back the same day (2026-02-30 would roll over to 03-02)
function isRealDate(year, month, day) {
  if (year < MIN_YEAR || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function calcAge(year, month, day) {
  const now = new Date();
  let age = now.getFullYear() - year;
  const birthdayNotYet =
    now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day);
  if (birthdayNotYet) age--;
  return age;
}

// Returns { valid, ...details } or { valid: false, reason }
export function validateIdcard(id) {
  const idStr = String(id).trim().toUpperCase();
  if (!/^\d{17}[\dX]$/.test(idStr)) {
    return { valid: false, reason: '格式错误：应为 18 位（最后一位可为 X）' };
  }

  let sum = 0;
  for (let i = 0; i < 17; i++) {
    sum += Number(idStr[i]) * WEIGHTS[i];
  }
  const expected = CHECK_CODES[sum % 11];
  if (idStr[17] !== expected) {
    return { valid: false, reason: '校验位不符，第 18 位应为 ' + expected };
  }

  const year = Number(idStr.slice(6, 10));
  const month = Number(idStr.slice(10, 12));
  const day = Number(idStr.slice(12, 14));
  if (!isRealDate(year, month, day)) {
    return { valid: false, reason: '出生日期不存在：' + formatDate(year, month, day) };
  }
  if (new Date(year, month - 1, day) > new Date()) {
    return { valid: false, reason: '出生日期在未来：' + formatDate(year, month, day) };
  }

  const genderCode = Number(idStr[16]);
  return {
    valid: true,
    birth: formatDate(year, month, day),
    gender: genderCode % 2 === 1 ? '男' : '女',
    age: calcAge(year, month, day),
    regionCode: idStr.slice(0, 6)
  };
}

export function register(server) {
  server.tool(
    'idcard_validate',
    '校验中国大陆 18 位身份证号是否合法（校验位算法 + 出生日期是否真实存在），合法时返回出生日期、年龄、性别和地区码。仅做格式校验，不查询真实身份。',
    { id: z.string().describe('18 位身份证号，末位可为 X') },
    async ({ id }) => {
      const r = validateIdcard(id);
      const text = r.valid
        ? `有效 ✓ 出生:${r.birth} 年龄:${r.age}岁 性别:${r.gender} 地区码:${r.regionCode}`
        : `无效 ✗ ${r.reason}`;
      return { content: [{ type: 'text', text }] };
    }
  );
}
