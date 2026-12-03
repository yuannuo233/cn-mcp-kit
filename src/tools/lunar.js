// lunar.js — tool: lunar_date (solar -> lunar, zodiac, ganzhi, solar terms)
import { z } from 'zod';
import { Solar } from 'lunar-javascript';

const DAY_MS = 24 * 60 * 60 * 1000;

function isRealDate(year, month, day) {
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

// Previous and next solar term around the given day
function neighborJieQi(lunar, year, month, day) {
  const target = Date.UTC(year, month - 1, day);
  const list = [];
  for (const [name, solar] of Object.entries(lunar.getJieQiTable())) {
    if (!/^[A-Z_]+$/.test(name)) {            // skip duplicate keys like DA_XUE
      list.push({ name, time: Date.UTC(solar.getYear(), solar.getMonth() - 1, solar.getDay()) });
    }
  }
  if (list.length === 0) return null;
  list.sort((a, b) => a.time - b.time);
  const prev = [...list].reverse().find(item => item.time <= target);
  const next = list.find(item => item.time > target);
  return { prev, next };
}

function formatTerm(term, target) {
  const diff = Math.round((term.time - target) / DAY_MS);   // positive = in the future
  const date = new Date(term.time);
  const md = `${date.getUTCMonth() + 1}月${date.getUTCDate()}日`;
  if (diff === 0) return `今天正是${term.name}（${md}）`;
  return diff > 0
    ? `下一个节气${term.name}还有 ${diff} 天（${md}）`
    : `上一个节气${term.name}已过 ${-diff} 天（${md}）`;
}

export function solarToLunar(year, month, day) {
  if (!isRealDate(year, month, day)) {
    return `日期无效：${year}-${month}-${day} 这一天不存在`;
  }
  const solar = Solar.fromYmd(year, month, day);
  const lunar = solar.getLunar();
  const lines = [
    `公历：${year}年${month}月${day}日 星期${solar.getWeekInChinese()}`,
    `农历：${lunar.toString()}`,
    `生肖：${lunar.getYearShengXiao()}`,
    `干支：${lunar.getYearInGanZhi()}年 ${lunar.getMonthInGanZhi()}月 ${lunar.getDayInGanZhi()}日`
  ];

  const current = lunar.getCurrentJieQi();
  const neighbors = neighborJieQi(lunar, year, month, day);
  if (current) {
    lines.push('节气：今天正是' + current.getName());
  } else if (neighbors && neighbors.prev && neighbors.next) {
    const target = Date.UTC(year, month - 1, day);
    lines.push('节气：' + formatTerm(neighbors.prev, target) + '；' + formatTerm(neighbors.next, target));
  }

  const festivals = [...lunar.getFestivals(), ...solar.getFestivals()].filter(Boolean);
  lines.push('节日：' + (festivals.length ? festivals.join('、') : '无'));
  lines.push('星座：' + solar.getXingZuo() + '座');
  return lines.join('\n');
}

export function register(server) {
  server.tool(
    'lunar_date',
    '公历日期转农历，返回农历日期、生肖、干支、节气（上一个/下一个各差几天）、节日和星座。不传日期则按今天计算。',
    {
      year: z.number().int().optional().describe('公历年，如 2026；省略则为今天'),
      month: z.number().int().min(1).max(12).optional().describe('公历月 1-12；省略则为今天'),
      day: z.number().int().min(1).max(31).optional().describe('公历日 1-31；省略则为今天')
    },
    async ({ year, month, day }) => {
      const provided = [year, month, day].filter(v => v !== undefined).length;
      if (provided > 0 && provided < 3) {
        return { content: [{ type: 'text', text: 'year、month、day 必须同时提供，或者全部省略（按今天计算）' }] };
      }
      let y = year, m = month, d = day;
      if (provided === 0) {
        const now = new Date();
        y = now.getFullYear();
        m = now.getMonth() + 1;
        d = now.getDate();
      }
      try {
        return { content: [{ type: 'text', text: solarToLunar(y, m, d) }] };
      } catch (e) {
        return { content: [{ type: 'text', text: '日期无效：' + e.message }] };
      }
    }
  );
}
