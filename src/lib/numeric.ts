// Разбор числовых ответов: десятичная запятая, дроби, множитель π, проверка NaN и единиц.

export interface ParseResult {
  ok: boolean;
  value?: number;
  error?: string;
}

const UNIT_ALIASES: Record<string, string[]> = {
  '°': ['°', 'град', 'градусов', 'градуса', 'градус', 'deg'],
  'рад': ['рад', 'rad', 'радиан', 'радиана'],
};

/** Разбирает строку вида «0,5», «-3», «1/8», «2π», «π/2», «3,14», с единицей или без. */
export function parseAnswer(raw: string, unit?: string): ParseResult {
  let s = raw.trim().toLowerCase().replace(/\s+/g, '');
  if (s === '') return { ok: false, error: 'Пустой ответ. Введи число.' };
  s = s.replace(/−/g, '-').replace(/,/g, '.').replace(/pi|пи/g, 'π');

  // отделяем единицу в конце
  const m = s.match(/^([-+0-9.π/*]+)(.*)$/);
  if (!m) return { ok: false, error: 'Не получилось прочитать число. Пример формата: 0,5 или 3/4 или π/2.' };
  const [, num, tail] = m;
  if (tail) {
    const known = Object.entries(UNIT_ALIASES).find(([, al]) => al.includes(tail));
    if (!known) return { ok: false, error: `Непонятная единица «${tail}». Напиши только число${unit ? ` (в ${unit})` : ''}.` };
    if (unit && known[0] !== unit) return { ok: false, error: `Ответ ожидается в «${unit}», а не в «${known[0]}». Переведи единицы.` };
    if (!unit) return { ok: false, error: 'Здесь ответ — безразмерное число, единица не нужна.' };
  }
  const v = evalSimple(num);
  if (v === null || !Number.isFinite(v)) return { ok: false, error: 'Это не число. Проверь запись (пример: 0,25).' };
  return { ok: true, value: v };
}

// «a», «aπ», «π», «a/b», «aπ/b», «-…»
function evalSimple(s: string): number | null {
  let sign = 1;
  if (s.startsWith('-')) { sign = -1; s = s.slice(1); } else if (s.startsWith('+')) s = s.slice(1);
  const parts = s.split('/');
  if (parts.length > 2) return null;
  const top = factor(parts[0]);
  if (top === null) return null;
  if (parts.length === 1) return sign * top;
  const bottom = factor(parts[1]);
  if (bottom === null || bottom === 0) return null;
  return (sign * top) / bottom;
}

function factor(t: string): number | null {
  t = t.replace(/\*/g, '');
  if (t === '') return null;
  const piCount = (t.match(/π/g) || []).length;
  if (piCount > 1) return null;
  const n = t.replace('π', '');
  let base = 1;
  if (n !== '') {
    if (!/^\d*\.?\d+$|^\d+\.$/.test(n)) return null;
    base = parseFloat(n);
  } else if (piCount === 0) return null;
  return piCount ? base * Math.PI : base;
}

export function checkNumeric(raw: string, answer: number, tolerance: number, unit?: string): { correct: boolean; error?: string; value?: number } {
  const r = parseAnswer(raw, unit);
  if (!r.ok) return { correct: false, error: r.error };
  return { correct: Math.abs((r.value as number) - answer) <= tolerance, value: r.value };
}
