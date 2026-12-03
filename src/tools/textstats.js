// textstats.js — tool: text_statistics (Chinese text statistics)
import { z } from 'zod';

// Word-style "字数": every Chinese character counts 1, every run of letters/digits counts 1
const WORD_RE = /\p{Script=Han}|(?:(?![\p{Script=Han}])[\p{L}\p{N}])+/gu;

export function analyzeText(text) {
  const count = (re) => (text.match(re) || []).length;
  // Spread to code points so an emoji counts as 1, not as 2 UTF-16 units
  const total = [...text].length;
  const nonWhitespace = [...text].filter(ch => !/\p{White_Space}/u.test(ch)).length;
  const han = count(/\p{Script=Han}/gu);
  const letters = count(/\p{L}/gu) - han;

  return {
    chars: total,
    charsNoSpace: nonWhitespace,
    words: count(WORD_RE),
    han,
    letters,
    digits: count(/\p{Nd}/gu),
    punctuation: count(/[\p{P}\p{S}]/gu),
    spaces: total - nonWhitespace,
    lines: text === '' ? 0 : text.split(/\r\n|\r|\n/).length,
    paragraphs: text.split(/\n\s*\n/).filter(p => p.trim()).length
  };
}

const LABELS = [
  ['words', '字数（每个汉字算 1，连续字母/数字算 1）'],
  ['chars', '字符数（含空白）'],
  ['charsNoSpace', '字符数（不含空白）'],
  ['han', '汉字'],
  ['letters', '字母'],
  ['digits', '数字'],
  ['punctuation', '标点符号'],
  ['spaces', '空白字符'],
  ['lines', '行数'],
  ['paragraphs', '段落数']
];

export function register(server) {
  server.tool(
    'text_statistics',
    '统计中文文本的字数、字符数、汉字数、字母数、数字数、标点数、行数和段落数。字数口径与 Word 一致（每个汉字算 1，连续字母或数字算 1 个）。',
    { text: z.string().describe('要统计的文本') },
    async ({ text }) => {
      const stats = analyzeText(text);
      const output = LABELS.map(([key, label]) => `${label}：${stats[key]}`).join('\n');
      return {
        content: [{ type: 'text', text: output }],
        structuredContent: stats
      };
    }
  );
}
