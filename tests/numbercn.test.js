import { test } from 'node:test';
import assert from 'node:assert/strict';
import { numberToChinese } from '../src/tools/numbercn.js';
import { cnNumberParse } from '../src/tools/cnnum.js';

const cases = [
  [0, '零'],
  [10, '十'],
  [15, '十五'],
  [110, '一百一十'],
  [110000, '十一万'],
  [100010, '十万零一十'],
  [100000001, '一亿零一'],
  [100010000, '一亿零一万'],
  [100001000, '一亿零一千'],
  [35000, '三万五千'],
  [1234567, '一百二十三万四千五百六十七'],
  [1000000000000, '一万亿'],
  [1234567890123456, '一千二百三十四万亿五千六百七十八亿九千零一十二万三千四百五十六'],
  ['1,234,567', '一百二十三万四千五百六十七'],
  ['007', '七'],
  [3.14, '三点一四'],
  [0.5, '零点五'],
  [-5, '负五'],
  [-0.5, '负零点五']
];

for (const [input, expected] of cases) {
  test(`numbercn ${JSON.stringify(input)} -> ${expected}`, () => {
    assert.equal(numberToChinese(input), expected);
  });
}

test('numbercn 大写输出', () => {
  assert.equal(numberToChinese(35000, { uppercase: true }), '叁万伍仟');
});

test('numbercn 非法输入返回 null', () => {
  for (const input of ['abc', '12a', '', '1e21', '1' + '0'.repeat(17)]) {
    assert.equal(numberToChinese(input), null);
  }
});

test('numbercn 与 cn_number_parse 互为逆运算', () => {
  for (const n of [0, 10, 15, 35000, 100010, 100000001, 1234056070]) {
    assert.equal(cnNumberParse(numberToChinese(n)), n);
  }
});
