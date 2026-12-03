import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solarToLunar } from '../src/tools/lunar.js';

test('2026-02-17 是春节（丙午马年正月初一）', () => {
  const text = solarToLunar(2026, 2, 17);
  assert.match(text, /农历：二〇二六年正月初一/);
  assert.match(text, /生肖：马/);
  assert.match(text, /干支：丙午年/);
  assert.match(text, /节日：春节/);
  assert.match(text, /星期二/);
});

test('节气日会明确标出', () => {
  assert.match(solarToLunar(2026, 2, 4), /今天正是立春/);
});

test('非节气日给出上一个和下一个节气', () => {
  const text = solarToLunar(2026, 2, 17);
  assert.match(text, /上一个节气立春已过 13 天/);
  assert.match(text, /下一个节气雨水还有 1 天/);
});

test('生肖按春节划分：立春后、春节前仍是蛇年', () => {
  assert.match(solarToLunar(2026, 2, 4), /生肖：蛇/);
  assert.match(solarToLunar(2026, 2, 17), /生肖：马/);
});

test('不存在的日期会被拒绝', () => {
  for (const [y, m, d] of [[2026, 2, 30], [2026, 13, 1], [2026, 0, 0], [2025, 2, 29]]) {
    assert.match(solarToLunar(y, m, d), /日期无效/);
  }
});

test('闰日 2024-02-29 可以转换', () => {
  assert.match(solarToLunar(2024, 2, 29), /农历：二〇二四年正月二十/);
});
