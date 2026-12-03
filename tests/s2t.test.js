import { test } from 'node:test';
import assert from 'node:assert/strict';
import { convertChinese } from '../src/tools/s2t.js';

test('简体转繁体', () => {
  assert.equal(convertChinese('简体中文', 'traditional'), '簡體中文');
  assert.equal(convertChinese('汉字', 'traditional'), '漢字');
});

test('繁体转简体', () => {
  assert.equal(convertChinese('簡體中文', 'simplified'), '简体中文');
  assert.equal(convertChinese('漢字', 'simplified'), '汉字');
});

test('常见异形字转换正确（头发 -> 頭髮，不是 頭發）', () => {
  assert.equal(convertChinese('头发', 'traditional'), '頭髮');
  assert.equal(convertChinese('頭髮', 'simplified'), '头发');
});

test('「干」转繁体为「幹」，「乾」转简体为「干」', () => {
  assert.equal(convertChinese('干', 'traditional'), '幹');
  assert.equal(convertChinese('乾', 'simplified'), '干');
});

test('空文本返回空字符串', () => {
  assert.equal(convertChinese('', 'traditional'), '');
  assert.equal(convertChinese('', 'simplified'), '');
});

test('非中文内容原样返回', () => {
  assert.equal(convertChinese('Hello 123', 'traditional'), 'Hello 123');
  assert.equal(convertChinese('Hello 123', 'simplified'), 'Hello 123');
});

test('往返转换无损', () => {
  const original = '香港和澳门回归祖国的怀抱，万里长城永不倒。';
  assert.equal(convertChinese(convertChinese(original, 'traditional'), 'simplified'), original);
});
