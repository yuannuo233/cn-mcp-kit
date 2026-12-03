// cnnum.js — tool: cn_number_parse (Chinese numerals -> arabic number)
import { z } from 'zod';

const DIGITS = {
  零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9,
  壹: 1, 贰: 2, 叁: 3, 肆: 4, 伍: 5, 陆: 6, 柒: 7, 捌: 8, 玖: 9
};
const UNITS = { 十: 10, 拾: 10, 百: 100, 佰: 100, 千: 1000, 仟: 1000 };

function isDigit(ch) { return ch in DIGITS; }
function isUnit(ch) { return ch in UNITS; }

// Parse a section without 万/亿. Returns NaN for invalid input.
// 五千零六 -> 5006, 十五 -> 15, 二〇二六 -> 2026
function parseSection(str) {
  if (str === '') return 0;

  // Pure digits are read one by one (year style): 二〇二六 -> 2026
  if (![...str].some(isUnit)) {
    return Number([...str].map(ch => DIGITS[ch]).join(''));
  }

  let total = 0;
  let current = 0;
  let lastUnit = Infinity;
  let lastWasDigit = false;
  for (const ch of str) {
    if (isDigit(ch)) {
      const d = DIGITS[ch];
      if (d === 0) continue;                 // 零 never changes the value
      if (lastWasDigit) return NaN;          // 五五百: two digits before one unit
      current += d;
      lastWasDigit = true;
    } else {
      if (current === 0) current = 1;        // 十五 = 15, not 0十5
      if (UNITS[ch] >= lastUnit) return NaN; // units must shrink: 千 > 百 > 十
      total += current * UNITS[ch];
      current = 0;
      lastUnit = UNITS[ch];
      lastWasDigit = false;
    }
  }
  return total + current;
}

// Parse a section that may contain one 万: 三千五百 -> 3500, 三万五千 -> 35000
function parseWan(str) {
  const pieces = str.split('万');
  if (pieces.length > 2) return NaN;
  const high = pieces.length === 2 ? parseSection(pieces[0]) : 0;
  if (pieces.length === 2 && high === 0) return NaN; // 万 needs a number before it
  return high * 1e4 + parseSection(pieces[pieces.length - 1]);
}

// Returns a number, or null when the input is not a valid Chinese numeral
export function cnNumberParse(input) {
  let str = String(input).trim();
  if (!str) return null;

  let negative = false;
  if (str[0] === '-' || str[0] === '负') {
    negative = true;
    str = str.slice(1);
    if (!str) return null;                                    // a lone sign is not a number
  }
  str = str.replace(/萬/g, '万').replace(/億/g, '亿');

  for (const ch of str) {
    if (!isDigit(ch) && !isUnit(ch) && ch !== '万' && ch !== '亿') return null;
  }

  const pieces = str.split('亿');
  if (pieces.length > 2) return null;                        // 一亿亿 is not valid
  const yi = pieces.length === 2 ? parseSection(pieces[0]) : 0;
  if (pieces.length === 2 && yi === 0) return null;          // 亿 needs a number before it
  if (Number.isNaN(yi)) return null;

  const low = parseWan(pieces[pieces.length - 1]);
  if (Number.isNaN(low)) return null;

  const result = yi * 1e8 + low;
  return negative && result !== 0 ? -result : result;
}

export function register(server) {
  server.tool(
    'cn_number_parse',
    '把中文数字转换成阿拉伯数字，如 三万五千零六 -> 35006。支持大写（壹贰叁）、繁体（萬億）、年份读法（二〇二六 -> 2026）和负数。无法解析时返回"无法解析"。',
    { text: z.string().describe('中文数字，如 三万五千零六') },
    async ({ text }) => {
      const n = cnNumberParse(text);
      return {
        content: [{ type: 'text', text: n === null ? '无法解析' : String(n) }]
      };
    }
  );
}
