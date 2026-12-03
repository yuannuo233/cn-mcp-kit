import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateIdcard } from '../src/tools/idcard.js';

const WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
const CHECK_CODES = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2'];

// Build an ID with a correct check digit for any 8-digit birth date
export function makeId(birth, seq = '001', region = '110105') {
  const base = region + birth + seq;
  let sum = 0;
  for (let i = 0; i < 17; i++) sum += Number(base[i]) * WEIGHTS[i];
  return base + CHECK_CODES[sum % 11];
}

test('已知合法样例 11010519491231002X', () => {
  const r = validateIdcard('11010519491231002X');
  assert.equal(r.valid, true);
  assert.equal(r.birth, '1949-12-31');
  assert.equal(r.gender, '女');
  assert.equal(r.regionCode, '110105');
});

test('小写 x 也能通过', () => {
  assert.equal(validateIdcard('11010519491231002x').valid, true);
});

test('格式错误', () => {
  for (const id of ['', '123', '11010519491231002', '11010519491231002A', '１１０１０５１９４９１２３１００２Ｘ']) {
    assert.equal(validateIdcard(id).valid, false);
  }
});

test('校验位错误会指出正确的一位', () => {
  const r = validateIdcard('110105194912310021');
  assert.equal(r.valid, false);
  assert.match(r.reason, /第 18 位应为 X/);
});

test('校验位正确但日期不存在（闰日、2 月 30 日、13 月）', () => {
  for (const birth of ['20010229', '20260230', '20261340', '20260431']) {
    const r = validateIdcard(makeId(birth));
    assert.equal(r.valid, false, birth);
    assert.match(r.reason, /出生日期不存在/);
  }
});

test('真正的闰日 2000-02-29 合法', () => {
  assert.equal(validateIdcard(makeId('20000229')).valid, true);
});

test('年龄按是否已过生日计算', () => {
  const now = new Date();
  const thisYear = now.getFullYear();
  const past = `${thisYear - 10}0101`;
  const future = `${thisYear - 10}1231`;
  assert.equal(validateIdcard(makeId(past)).age, 10);
  assert.ok([9, 10].includes(validateIdcard(makeId(future)).age));
});

test('第 17 位奇数为男、偶数为女', () => {
  assert.equal(validateIdcard(makeId('20000101', '001')).gender, '男');
  assert.equal(validateIdcard(makeId('20000101', '002')).gender, '女');
});
