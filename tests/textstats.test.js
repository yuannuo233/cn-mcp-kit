import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeText } from '../src/tools/textstats.js';

test('空文本全部为 0', () => {
  assert.deepEqual(analyzeText(''), {
    chars: 0, charsNoSpace: 0, words: 0, han: 0, letters: 0, digits: 0, punctuation: 0, spaces: 0, lines: 0, paragraphs: 0
  });
});

test('字数口径与 Word 一致：汉字算 1，连续字母/数字算 1', () => {
  const s = analyzeText('中文abc 你好，world! 123 😀\n\n第二行');
  assert.equal(s.words, 10);          // 中文 abc 你好 world 123 第二行
  assert.equal(s.han, 7);
  assert.equal(s.letters, 8);
  assert.equal(s.digits, 3);
  assert.equal(s.punctuation, 3);     // ， ! 和 emoji
  assert.equal(s.chars, 26);          // emoji 算 1 个字符
  assert.equal(s.charsNoSpace, 21);
  assert.equal(s.spaces, 5);
  assert.equal(s.lines, 3);
  assert.equal(s.paragraphs, 2);
});

test('字母紧挨汉字时不会吞成一个词', () => {
  // abc 是 1 个词，中、文 各算 1 个字
  assert.equal(analyzeText('abc中文').words, 3);
  assert.equal(analyzeText('中文abc').words, 3);
});

test('Windows 换行符按一行算', () => {
  assert.equal(analyzeText('a\r\nb').lines, 2);
});
