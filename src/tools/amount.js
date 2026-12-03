// amount.js — tool: amount_to_chinese (number -> RMB uppercase)
import { z } from 'zod';

const DIGITS = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'];
const UNITS = ['', '拾', '佰', '仟'];
const GROUPS = ['', '万', '亿', '万亿'];
// 10 trillion. Beyond this, "cents" would leave JavaScript's safe integer range.
const MAX_ABS = 1e13;

// Convert a number below 10000, e.g. 3024 -> 叁仟零贰拾肆
function sectionToChinese(num) {
  let result = '';
  let zero = false;
  let unitPos = 0;
  while (num > 0) {
    const d = num % 10;
    if (d === 0) {
      zero = true;
    } else {
      // Only insert 零 when lower digits were already written,
      // otherwise 100 would become 壹佰零
      if (zero && result) result = '零' + result;
      zero = false;
      result = DIGITS[d] + UNITS[unitPos] + result;
    }
    unitPos++;
    num = Math.floor(num / 10);
  }
  return result;
}

export function amountToChinese(amount) {
  if (!Number.isFinite(amount) || Math.abs(amount) >= MAX_ABS) {
    return '金额超出支持范围（绝对值不能超过 10 万亿）';
  }
  // Round to cents first, then only use integers below.
  // toPrecision(16) removes float noise such as 1.005 * 100 = 100.49999999999999
  const cents = Math.round(Number((amount * 100).toPrecision(16)));
  if (cents === 0) return '零元整';

  const negative = cents < 0;
  const abs = Math.abs(cents);
  const yuan = Math.floor(abs / 100);
  const jiao = Math.floor(abs / 10) % 10;
  const fen = abs % 10;

  // Collect integer part in 4-digit groups, high to low
  const secs = [];
  let n = yuan;
  let groupIdx = 0;
  while (n > 0) {
    secs.unshift({ v: n % 10000, idx: groupIdx });
    n = Math.floor(n / 10000);
    groupIdx++;
  }

  // Two rules for inserting 零 between groups:
  // 1. a whole group is zero (一亿[零]一千)
  // 2. the group's top digit is missing, v < 1000 (一亿[零]一万)
  let yuanText = '';
  let pendingZero = false;
  for (const { v, idx } of secs) {
    if (v === 0) {
      if (yuanText) pendingZero = true;
      continue;
    }
    if (yuanText && (pendingZero || v < 1000)) yuanText += '零';
    pendingZero = false;
    yuanText += sectionToChinese(v) + GROUPS[idx];
  }
  if (yuan > 0) {
    yuanText += '元';
    if (jiao === 0 && fen === 0) yuanText += '整';
  }

  let decimal = '';
  if (jiao > 0) decimal += DIGITS[jiao] + '角';
  else if (yuan > 0 && fen > 0) decimal += '零';
  if (fen > 0) decimal += DIGITS[fen] + '分';

  return (negative ? '负' : '') + yuanText + decimal;
}

export function register(server) {
  server.tool(
    'amount_to_chinese',
    '把数字金额转换成人民币大写，支持负数（加"负"字）。如 1234.56 -> 壹仟贰佰叁拾肆元伍角陆分',
    { amount: z.number().describe('金额数字（元），最多两位小数，如 1234.56') },
    async ({ amount }) => ({
      content: [{ type: 'text', text: amountToChinese(amount) }]
    })
  );
}
