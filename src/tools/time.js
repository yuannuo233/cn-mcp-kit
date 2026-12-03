// time.js — tools: current_time, time_diff
// Models have no clock. These tools give them a real one.
import { z } from 'zod';

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
const DAY_MS = 24 * 60 * 60 * 1000;

const pad = n => String(n).padStart(2, '0');
const startOfDay = date => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

function offsetString(date) {
  const minutes = -date.getTimezoneOffset();
  const sign = minutes >= 0 ? '+' : '-';
  const abs = Math.abs(minutes);
  return `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

function full(date) {
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())} 星期${WEEKDAYS[date.getDay()]}`;
}

function dayOnly(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} 星期${WEEKDAYS[date.getDay()]}`;
}

export function nowInfo(now = new Date()) {
  return {
    local: full(now),
    iso: now.toISOString(),
    unix: Math.floor(now.getTime() / 1000),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'unknown',
    utcOffset: offsetString(now)
  };
}

// Parse an ISO-like local time, a date, or a unix timestamp. Returns null when invalid.
export function parseTime(input) {
  if (input === undefined || input === null) return null;
  const str = String(input).trim();
  if (!str) return null;
  if (/^(now|现在|当前)$/i.test(str)) return new Date();

  // Only 10 digits (seconds) or 13 digits (ms) are timestamps; "2026" is too short and would be a year
  if (/^\d+$/.test(str)) {
    if (str.length !== 10 && str.length !== 13) return null;
    const date = new Date(str.length === 10 ? Number(str) * 1000 : Number(str));
    return Number.isNaN(date.getTime()) ? null : date;
  }

  // 2026-12-02, 2026-12-02 21:40, 2026年12月2日 21:40:05 (all treated as local time)
  const normalized = str.replace(/年|月/g, '-').replace(/日/g, '').replace(/\//g, '-').replace(' ', 'T');
  const m = normalized.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:T(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (m) {
    const [, y, mo, d, h = '0', mi = '0', s = '0'] = m;
    const nums = [y, mo, d, h, mi, s].map(Number);
    const date = new Date(nums[0], nums[1] - 1, nums[2], nums[3], nums[4], nums[5]);
    const real = date.getFullYear() === nums[0] && date.getMonth() === nums[1] - 1 &&
      date.getDate() === nums[2] && date.getHours() === nums[3];
    return real ? date : null;
  }

  // Anything with a timezone (…Z or …+08:00) is left to the built-in parser
  const date = new Date(str);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function describeDuration(ms) {
  let minutes = Math.round(Math.abs(ms) / 60000);
  if (minutes < 1) return '不到 1 分钟';
  let days = Math.floor(minutes / 1440);
  minutes %= 1440;
  const hours = Math.floor(minutes / 60);
  minutes %= 60;
  const parts = [];
  if (days >= 365) {
    parts.push(`${Math.floor(days / 365)} 年`);
    days %= 365;
  }
  if (days) parts.push(`${days} 天`);
  if (hours) parts.push(`${hours} 小时`);
  if (minutes) parts.push(`${minutes} 分钟`);
  return parts.join(' ');
}

// Calendar relationship between two moments: 今天 / 昨天 / 前天 / 明天 / 后天 / n 天前
export function calendarRelation(base, target) {
  const delta = Math.round((startOfDay(target) - startOfDay(base)) / DAY_MS);
  const words = { '-2': '前天', '-1': '昨天', '0': '今天', '1': '明天', '2': '后天' };
  const word = words[delta] ?? (delta < 0 ? `${-delta} 天前` : `${delta} 天后`);
  return { delta, word };
}

export function timeDiff(target, base = new Date()) {
  const ms = target.getTime() - base.getTime();
  const relation = calendarRelation(base, target);
  const duration = describeDuration(ms);
  // 今天/昨天/前天/明天/后天 are fixed words; other distances read "日历上是 37 天前"
  const dayWord = Math.abs(relation.delta) <= 2 ? `属于${relation.word}` : `日历上是 ${relation.word}`;
  let conclusion;
  if (duration === '不到 1 分钟') conclusion = '两个时间几乎相同（就是现在）';
  else if (ms < 0) conclusion = `目标时间是 ${duration}前，${dayWord}`;
  else conclusion = `目标时间是 ${duration}后，${dayWord}`;
  return { ms, duration, relation, conclusion };
}

export function register(server) {
  server.tool(
    'current_time',
    '获取当前真实时间（本机时区），含今天、昨天、明天的日期。凡是要回答"今天几号""现在几点"，或要判断"刚才/昨天/上周/几天前"时，必须先调用本工具，不要凭记忆猜测日期。',
    {},
    async () => {
      const now = new Date();
      const info = nowInfo(now);
      const text = [
        `现在：${info.local}`,
        `时区：${info.timezone} (UTC${info.utcOffset})`,
        `ISO：${info.iso}`,
        `时间戳：${info.unix}`,
        `今天：${dayOnly(now)}`,
        `昨天：${dayOnly(new Date(startOfDay(now) - DAY_MS))}`,
        `明天：${dayOnly(new Date(startOfDay(now) + DAY_MS))}`,
        '提示：涉及"刚才、昨天、上周、几天前"等相对时间，一律以本时间为基准推算。'
      ].join('\n');
      return { content: [{ type: 'text', text }], structuredContent: info };
    }
  );

  server.tool(
    'time_diff',
    '计算某个时间点距离现在（或距离另一个时间）多久，并给出"今天/昨天/前天/明天/后天/n 天前"的日历关系。用来准确描述"这件事是刚发生的还是昨天发生的"。时间按本机时区解析。',
    {
      target: z.string().describe('目标时间：2026-12-02、2026-12-02 21:40、2026年12月2日 21:40、ISO 带时区字符串或 Unix 时间戳；"now" 表示现在'),
      base: z.string().optional().describe('基准时间，省略则为现在。格式同 target')
    },
    async ({ target, base }) => {
      const targetDate = parseTime(target);
      const baseDate = base === undefined ? new Date() : parseTime(base);
      if (!targetDate || !baseDate) {
        return { content: [{ type: 'text', text: `无法识别的时间格式：${!targetDate ? target : base}` }] };
      }
      const diff = timeDiff(targetDate, baseDate);
      const text = [
        `基准时间：${full(baseDate)}`,
        `目标时间：${full(targetDate)}`,
        `结论：${diff.conclusion}`
      ].join('\n');
      return { content: [{ type: 'text', text }], structuredContent: { ...diff.relation, duration: diff.duration, ms: diff.ms } };
    }
  );
}
