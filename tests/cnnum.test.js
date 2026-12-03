import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cnNumberParse } from '../src/tools/cnnum.js';

const valid = [
  ['十五', 15],
  ['三万五千零六', 35006],
  ['一千零五十', 1050],
  ['一亿', 1e8],
  ['一万', 1e4],
  ['十二亿三千四百零五万六千零七十', 1234056070],
  ['壹佰贰拾', 120],
  ['拾伍', 15],
  ['三萬五千', 35000],
  ['二〇二六', 2026],
  ['零', 0],
  ['负十五', -15],
  ['-两百', -200],
  ['  一百  ', 100]
];

for (const [input, expected] of valid) {
  test(`cnnum "${input}" -> ${expected}`, () => {
    assert.equal(cnNumberParse(input), expected);
  });
}

// regression: garbage used to return a wrong number silently (三五abc -> 8, 你好 -> 0)
const invalid = ['', '三五abc', '你好', '五五百', '一亿亿', '廿', '万亿', '亿', '-', 'abc', '12'];

for (const input of invalid) {
  test(`cnnum 无法解析 "${input}"`, () => {
    assert.equal(cnNumberParse(input), null);
  });
}
