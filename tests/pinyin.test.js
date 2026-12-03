import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hanziToPinyin } from '../src/tools/pinyin.js';

test('常规转换带声调', () => {
  assert.equal(hanziToPinyin('你好'), 'nǐ hǎo');
  assert.equal(hanziToPinyin('中国'), 'zhōng guó');
});

test('tone=false 时输出无声调', () => {
  assert.equal(hanziToPinyin('你好', { tone: false }), 'ni hao');
  assert.equal(hanziToPinyin('中国', { tone: false }), 'zhong guo');
});

test('多音字按词定音', () => {
  assert.equal(hanziToPinyin('重庆'), 'chóng qìng');
  assert.equal(hanziToPinyin('银行'), 'yín háng');
  assert.equal(hanziToPinyin('长城'), 'cháng chéng');
});

test('空文本返回空字符串（明确为空，不是报错）', () => {
  assert.equal(hanziToPinyin(''), '');
});

test('标点原样保留', () => {
  assert.equal(hanziToPinyin('你好，世界！'), 'nǐ hǎo ， shì jiè ！');
});

test('同音多字逐个标注', () => {
  assert.equal(hanziToPinyin('山'), 'shān');
  assert.equal(hanziToPinyin('日'), 'rì');
});
