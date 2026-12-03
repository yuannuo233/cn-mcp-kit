// numbercn.js — tool: number_to_chinese (arabic number -> Chinese reading)
import { z } from 'zod';

const DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const UNITS = ['', '十', '百', '千'];
const GROUPS = ['', '万', '亿', '万亿'];
const UPPER = {
  零: '零', 一: '壹', 二: '贰', 三: '叁', 四: '肆', 五: '伍', 六: '陆', 七: '柒', 八: '捌', 九: '玖',
  十: '拾', 百: '佰', 千: '仟'
};

// Convert one 4-digit group (zero padded). In the highest group of a number,
// 10-19 read as 十X (十五), while lower groups keep 一十 (十万零一十).
function sectionText(group, isTop) {
  if (Number(group) === 0) return '';
  let result = '';
  let zero = false;
  const omitOne = isTop && Number(group) >= 10 && Number(group) < 20;
  for (let pos = 3; pos >= 0; pos--) {
    const d = Number(group[pos]);
    if (d === 0) {
      zero = true;
      continue;
    }
    if (zero && result) result = '零' + result;
    zero = false;
    const digit = omitOne && pos === 2 ? '' : DIGITS[d];
    result = digit + UNITS[3 - pos] + result;
  }
  return result;
}

// Returns the Chinese reading, or null when the input cannot be parsed
export function numberToChinese(input, { uppercase = false } = {}) {
  let str = String(input).trim().replace(/[,，\s]/g, '').replace(/^[￥¥]/, '');
  if (!str) return null;

  let negative = false;
  if (str[0] === '-' || str[0] === '负') {
    negative = true;
    str = str.slice(1);
  }
  if (!/^\d+(\.\d+)?$/.test(str)) return null;

  let [intPart, decPart = ''] = str.split('.');
  intPart = intPart.replace(/^0+(?=\d)/, '');   // 007 -> 7
  if (intPart.length > 16) return null;         // larger than 万亿

  let intText = '零';
  if (intPart !== '0') {
    const groups = [];
    for (let end = intPart.length; end > 0; end -= 4) {
      groups.unshift(intPart.slice(Math.max(0, end - 4), end).padStart(4, '0'));
    }
    intText = '';
    let pendingZero = false;
    groups.forEach((g, i) => {
      if (Number(g) === 0) {
        if (intText) pendingZero = true;
        return;
      }
      if (intText && (pendingZero || Number(g) < 1000)) intText += '零';
      pendingZero = false;
      intText += sectionText(g, i === 0) + GROUPS[groups.length - 1 - i];
    });
  }

  let text = intText;
  if (decPart) text += '点' + [...decPart].map(d => DIGITS[Number(d)]).join('');
  if (negative && (intPart !== '0' || /[1-9]/.test(decPart))) text = '负' + text;
  if (uppercase) text = [...text].map(c => UPPER[c] ?? c).join('');
  return text;
}

export function register(server) {
  server.tool(
    'number_to_chinese',
    '把阿拉伯数字转成中文读法，如 35000 -> 三万五千，3.14 -> 三点一四，-5 -> 负五。可选输出大写（叁万伍仟）。用于把数字读出来或写成文章。',
    {
      number: z.union([z.number(), z.string()]).describe('数字，如 35000 或 "1,234,567"'),
      uppercase: z.boolean().optional().default(false).describe('是否用大写数字（壹贰叁），默认 false')
    },
    async ({ number, uppercase }) => {
      const text = numberToChinese(number, { uppercase });
      return { content: [{ type: 'text', text: text ?? '无法解析' }] };
    }
  );
}
