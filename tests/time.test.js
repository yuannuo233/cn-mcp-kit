import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTime, describeDuration, calendarRelation, timeDiff, nowInfo } from '../src/tools/time.js';

const at = (y, m, d, h = 0, mi = 0, s = 0) => new Date(y, m - 1, d, h, mi, s);

test('parseTime 支持常用写法', () => {
  const expected = at(2026, 12, 2, 21, 40);
  for (const input of ['2026-12-02 21:40', '2026-12-02T21:40:00', '2026年12月2日 21:40', '2026/12/02 21:40']) {
    assert.equal(parseTime(input).getTime(), expected.getTime(), input);
  }
  assert.equal(parseTime('2026-12-02').getTime(), at(2026, 12, 2).getTime());
  assert.equal(parseTime('2026-12-02T13:40:00Z').getTime(), at(2026, 12, 2, 21, 40).getTime());
});

test('parseTime 支持 Unix 时间戳（秒和毫秒）', () => {
  const ms = at(2026, 12, 2, 21, 40).getTime();
  assert.equal(parseTime(String(Math.floor(ms / 1000))).getTime(), ms);
  assert.equal(parseTime(String(ms)).getTime(), ms);
});

test('parseTime 遇到不存在的日期返回 null', () => {
  for (const input of ['', 'abc', '2026-02-30', '2026-13-01', '2026-12-02 25:00', '2026', 'noww', null, undefined]) {
    assert.equal(parseTime(input), null, String(input));
  }
});

test('describeDuration 中文时长', () => {
  assert.equal(describeDuration(20 * 1000), '不到 1 分钟');
  assert.equal(describeDuration(39 * 60000), '39 分钟');
  assert.equal(describeDuration((26 * 60 + 5) * 60000), '1 天 2 小时 5 分钟');
  assert.equal(describeDuration((400 * 1440 + 30) * 60000), '1 年 35 天 30 分钟');
  assert.equal(describeDuration(-39 * 60000), '39 分钟');
});

test('calendarRelation 今天 / 昨天 / 前天 / 明天 / 后天', () => {
  const base = at(2026, 12, 2, 22, 18);
  assert.equal(calendarRelation(base, at(2026, 12, 2, 0, 5)).word, '今天');
  assert.equal(calendarRelation(base, at(2026, 12, 1, 23, 50)).word, '昨天');
  assert.equal(calendarRelation(base, at(2026, 11, 30, 9, 0)).word, '前天');
  assert.equal(calendarRelation(base, at(2026, 12, 3, 0, 0)).word, '明天');
  assert.equal(calendarRelation(base, at(2026, 12, 4, 9, 0)).word, '后天');
  assert.equal(calendarRelation(base, at(2026, 11, 26, 9, 0)).word, '6 天前');
  assert.equal(calendarRelation(base, at(2026, 12, 10, 9, 0)).word, '8 天后');
});

test('time_diff 判断"刚刚"和"昨天"（跨午夜也算对）', () => {
  const base = at(2026, 12, 2, 22, 18, 30);
  assert.equal(timeDiff(at(2026, 12, 2, 21, 40), base).conclusion, '目标时间是 39 分钟前，属于今天');
  assert.equal(timeDiff(at(2026, 12, 1, 23, 50), base).conclusion, '目标时间是 22 小时 29 分钟前，属于昨天');
  assert.equal(timeDiff(at(2026, 11, 30, 9, 0), base).conclusion, '目标时间是 2 天 13 小时 19 分钟前，属于前天');
  assert.equal(timeDiff(at(2026, 12, 4, 9, 0), base).conclusion, '目标时间是 1 天 10 小时 42 分钟后，属于后天');
  assert.equal(timeDiff(at(2026, 11, 26, 9, 0), base).conclusion, '目标时间是 6 天 13 小时 19 分钟前，日历上是 6 天前');
  assert.equal(timeDiff(base, base).conclusion, '两个时间几乎相同（就是现在）');
});

test('nowInfo 返回可用的时区信息', () => {
  const info = nowInfo(at(2026, 12, 2, 22, 18, 30));
  assert.match(info.local, /^2026年12月2日 22:18:30 星期三$/);
  assert.match(info.utcOffset, /^[+-]\d{2}:\d{2}$/);
  assert.equal(typeof info.unix, 'number');
});
