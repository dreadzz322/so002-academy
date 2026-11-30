// Общие элементы интерфейса
import katex from 'katex';
import { useMemo, type ReactNode } from 'react';

export function Tex({ tex, block = false }: { tex: string; block?: boolean }) {
  const html = useMemo(() => {
    try { return katex.renderToString(tex, { displayMode: block, throwOnError: false, strict: 'ignore' }); }
    catch { return tex; }
  }, [tex, block]);
  // KaTeX формирует безопасную разметку из нашей собственной строки формулы (не из пользовательского ввода)
  return block
    ? <div className="formula" dangerouslySetInnerHTML={{ __html: html }} />
    : <span dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Sheet({ code, children, right }: { code: string; children: ReactNode; right?: string }) {
  return (
    <section className="sheet">
      <div className="sheet-head"><span>Архив / {code}</span><span>{right ?? '30.11.2026 / v1.3'}</span></div>
      {children}
    </section>
  );
}

export function Slider(props: {
  label: string; value: number; min: number; max: number; step: number;
  onChange: (v: number) => void; format?: (v: number) => string;
}) {
  const { label, value, min, max, step, onChange, format } = props;
  return (
    <label className="ctl">
      <span>{label}: <output>{format ? format(value) : value}</output></span>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))} aria-label={label} />
    </label>
  );
}

export function FieldNote({ children, title = 'Полевая заметка' }: { children: ReactNode; title?: string }) {
  return <aside className="fieldnote"><div className="label">{title}</div>{children}</aside>;
}

export const fmt = (v: number, d = 3) => {
  if (!Number.isFinite(v)) return '—';
  const s = v.toFixed(d);
  // крошечные отрицательные погрешности округляются до «−0,000» — показываем просто 0
  return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('.', ',');
};

/** Подпись угла кратно π, если возможно (например «π/2», «3π/2») */
export function piLabel(rad: number): string {
  const q = rad / Math.PI;
  for (const den of [1, 2, 3, 4, 6]) {
    const num = Math.round(q * den);
    if (Math.abs(q * den - num) < 1e-9) {
      if (num === 0) return '0';
      const n = num === 1 ? '' : num === -1 ? '−' : String(num).replace('-', '−');
      return den === 1 ? `${n}π` : `${n}π/${den}`;
    }
  }
  return fmt(rad, 3);
}
