import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toHalfwidth, toFullwidth } from '../src/tools/fullwidth.js';

test('全角字母数字转半角', () => {
  assert.equal(toHalfwidth('Ｈｅｌｌｏ１２３', false), 'Hello123');
  assert.equal(toHalfwidth('ａｂｃ！？', false), 'abc!?');
});

test('全角空格转普通空格', () => {
  assert.equal(toHalfwidth('a　b', false), 'a b');
});

test('默认不动中文特有标点', () => {
  assert.equal(toHalfwidth('世界。《书》【a】', false), '世界。《书》【a】');
});

test('punctuation=true 时同时转换中文标点', () => {
  assert.equal(toHalfwidth('你好，世界。《书》【a】「引号」', true), '你好,世界.<书>[a]"引号"');
  assert.equal(toHalfwidth('等等……和——', true), '等等...和--');
});

test('半角转全角', () => {
  // 普通空格保持不变（不会被转成全角空格）
  assert.equal(toFullwidth('Hello 123!?', false), 'Ｈｅｌｌｏ １２３！？');
  assert.equal(toFullwidth('(a)', false), '（ａ）');
});

test('半角转全角时引号自动区分开合，词内撇号用 ’', () => {
  assert.equal(toFullwidth('他说"好"，it\'s ok', true), '他说“好”，ｉｔ’ｓ ｏｋ');
});

test('往返转换基本无损', () => {
  const origin = 'Hello 123 abc';
  assert.equal(toHalfwidth(toFullwidth(origin, false), false), origin);
});

test('没有可转换内容时原样返回', () => {
  assert.equal(toHalfwidth('中文 Only', false), '中文 Only');
  assert.equal(toFullwidth('中文', false), '中文');
});
