// fullwidth.js — tool: fullwidth_convert (fullwidth <-> halfwidth)
import { z } from 'zod';

// Chinese-only punctuation outside the FF01-FF5E block
const FULL_TO_HALF = {
  '。': '.', '、': ',', '；': ';', '：': ':', '！': '!', '？': '?',
  '（': '(', '）': ')', '【': '[', '】': ']', '《': '<', '》': '>',
  '“': '"', '”': '"', '‘': "'", '’': "'", '「': '"', '」': '"', '『': "'", '』': "'",
  '～': '~'
};
const HALF_TO_FULL = {
  ',': '，', '.': '。', ';': '；', ':': '：', '!': '！', '?': '？',
  '(': '（', ')': '）', '[': '【', ']': '】'
};

// Fullwidth ！ (U+FF01) maps to ASCII ! (U+0021): the offset between the two blocks
const OFFSET = 0xFEE0;

export function toHalfwidth(text, punctuation) {
  // The Chinese ellipsis …… is two characters but equals three dots
  const source = punctuation ? text.replace(/……/g, '...') : text;
  return [...source].map(ch => {
    if (punctuation && ch in FULL_TO_HALF) return FULL_TO_HALF[ch];
    const code = ch.codePointAt(0);
    if (code === 0x3000) return ' ';                               // 全角空格
    if (code >= 0xFF01 && code <= 0xFF5E) return String.fromCodePoint(code - OFFSET);
    if (punctuation && ch === '…') return '...';
    if (punctuation && ch === '—') return '-';
    return ch;
  }).join('');
}

const isWordChar = ch => ch !== undefined && /[\p{L}\p{N}]/u.test(ch);

export function toFullwidth(text, punctuation) {
  const chars = [...text];
  let openDouble = true;
  let openSingle = true;
  return chars.map((ch, i) => {
    if (punctuation && ch in HALF_TO_FULL) return HALF_TO_FULL[ch];
    const code = ch.codePointAt(0);
    // ASCII quotes have no direction: alternate open/close, except an apostrophe inside a word
    if (punctuation && ch === '"') { openDouble = !openDouble; return openDouble ? '”' : '“'; }
    if (punctuation && ch === "'") {
      if (isWordChar(chars[i - 1]) && isWordChar(chars[i + 1])) return '’';
      openSingle = !openSingle;
      return openSingle ? '’' : '‘';
    }
    if (punctuation && ch === '…') return '……';
    if (code >= 0x21 && code <= 0x7E) return String.fromCodePoint(code + OFFSET);
    return ch;
  }).join('');
}

export function register(server) {
  server.tool(
    'fullwidth_convert',
    '全角与半角互相转换，如 Ｈｅｌｌｏ１２３ -> Hello123。可选同时转换中文特有标点（。、《》【》“” 等），默认只转换全角字母、数字和符号。',
    {
      text: z.string().describe('要转换的文本'),
      to: z.enum(['halfwidth', 'fullwidth']).describe('目标：halfwidth=转半角，fullwidth=转全角'),
      punctuation: z.boolean().optional().default(false).describe('是否同时转换中文特有标点，默认 false')
    },
    async ({ text, to, punctuation }) => {
      const result = to === 'halfwidth' ? toHalfwidth(text, punctuation) : toFullwidth(text, punctuation);
      return { content: [{ type: 'text', text: result }] };
    }
  );
}
