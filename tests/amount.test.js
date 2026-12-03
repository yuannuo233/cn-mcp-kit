import { test } from 'node:test';
import assert from 'node:assert/strict';
import { amountToChinese } from '../src/tools/amount.js';

const cases = [
  [0, '零元整'],
  [100, '壹佰元整'],
  [12, '壹拾贰元整'],
  [1234.56, '壹仟贰佰叁拾肆元伍角陆分'],
  [1005, '壹仟零伍元整'],
  [1050, '壹仟零伍拾元整'],
  [1000000, '壹佰万元整'],
  [100000000, '壹亿元整'],
  [1000000000, '壹拾亿元整'],
  [100000001, '壹亿零壹元整'],
  [100010000, '壹亿零壹万元整'],
  [100001000, '壹亿零壹仟元整'],
  [10502030.05, '壹仟零伍拾万贰仟零叁拾元零伍分'],
  [1000000000000, '壹万亿元整'],
  [0.5, '伍角'],
  [0.05, '伍分'],
  [0.55, '伍角伍分'],
  [1.05, '壹元零伍分'],
  [0.29, '贰角玖分'],
  // regression: float noise used to turn 1.999 into "壹元玖角undefined分"
  [1.999, '贰元整'],
  [1.005, '壹元零壹分'],
  [-5, '负伍元整'],
  [-0.07, '负柒分']
];

for (const [input, expected] of cases) {
  test(`amount ${input} -> ${expected}`, () => {
    assert.equal(amountToChinese(input), expected);
  });
}

test('金额超出范围时给出提示而不是报错', () => {
  assert.match(amountToChinese(1e13), /超出支持范围/);
  assert.match(amountToChinese(Infinity), /超出支持范围/);
  assert.match(amountToChinese(NaN), /超出支持范围/);
});
