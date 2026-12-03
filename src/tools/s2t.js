// s2t.js — tool: s2t_convert (simplified <-> traditional Chinese)
import { z } from 'zod';
import OpenCC from 'opencc-js';

// Converters are expensive to create: build once, reuse
const s2t = OpenCC.Converter({ from: 'cn', to: 't' });
const t2s = OpenCC.Converter({ from: 't', to: 'cn' });

// Pure function so tests can call it without a server
export function convertChinese(text, to) {
  return to === 'traditional' ? s2t(text) : t2s(text);
}

export function register(server) {
  server.tool(
    's2t_convert',
    '简体和繁体中文互相转换，能区分常见异形字（头发 -> 頭髮，干 -> 幹）。用于把文本转成繁体或转回简体。',
    {
      text: z.string().describe('要转换的中文文本'),
      to: z.enum(['traditional', 'simplified']).describe('转换方向：traditional=转繁体，simplified=转简体')
    },
    async ({ text, to }) => ({ content: [{ type: 'text', text: convertChinese(text, to) }] })
  );
}
