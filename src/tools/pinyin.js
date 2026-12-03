// pinyin.js — tool: hanzi_pinyin (Chinese -> pinyin, with polyphone support)
import { z } from 'zod';
import { pinyin } from 'pinyin-pro';

// Pure function so tests can call it without a server
export function hanziToPinyin(text, { tone = true } = {}) {
  // toneType: 'symbol' -> hǎo, 'none' -> hao
  return pinyin(text, { toneType: tone ? 'symbol' : 'none' });
}

export function register(server) {
  server.tool(
    'hanzi_pinyin',
    '把中文转成拼音，能按词定多音字（重庆 -> chóng qìng，银行 -> yín háng）。用于给汉字标注读音、做注音练习或核对发音。',
    {
      text: z.string().describe('中文文本'),
      tone: z.boolean().optional().default(true).describe('是否带声调（默认 true，如 hǎo）')
    },
    async ({ text, tone }) => ({ content: [{ type: 'text', text: hanziToPinyin(text, { tone }) }] })
  );
}
