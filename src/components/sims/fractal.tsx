// Модели главы VI: подсчёт клеток, лупа для маски, детектор резонансов
import { useEffect, useMemo, useRef, useState } from 'react';
import { Slider, fmt } from '../ui';
import { sierpinskiBoxes, slope, minimalResonance, describeResonance, tvExponent } from '../../lib/fractal';
import { phaseMask, multiscale } from '../../lib/fft';

/* ---------- Подсчёт клеток на треугольнике Серпинского ---------- */
export function BoxCountSim() {
  const [level, setLevel] = useState(6);
  const [k, setK] = useState(3);
  const ref = useRef<HTMLCanvasElement>(null);
  const S = 256;
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, S, S);
    const n = 2 ** level, c = S / n;
    ctx.fillStyle = '#233D49';
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i & j) === 0) ctx.fillRect(i * c, S - (j + 1) * c, c, c);
    // сетка клеток размера 2^−k и подсветка занятых
    const m = 2 ** k, b = S / m, shift = Math.max(0, k - level);
    ctx.strokeStyle = 'rgba(150,55,46,0.85)'; ctx.lineWidth = 1;
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) if (((i >> shift) & (j >> shift)) === 0) ctx.strokeRect(i * b + 0.5, S - (j + 1) * b + 0.5, b - 1, b - 1);
  }, [level, k]);
  const ks = [1, 2, 3, 4, 5, 6, 7, 8];
  const counts = ks.map((kk) => sierpinskiBoxes(level, kk));
  const xs = ks.map((kk) => kk * Math.log10(2)), ys = counts.map((c) => Math.log10(c));
  const fitK = ks.filter((kk) => kk <= level);
  const fit = fitK.length >= 2 ? slope(fitK.map((kk) => kk * Math.log10(2)), fitK.map((kk) => Math.log10(counts[kk - 1]))) : NaN;
  const W = 300, H = 200, X = (x: number) => 20 + (x / xs[7]) * (W - 30), Y = (y: number) => H - 20 - (y / ys[7]) * (H - 30);
  return (
    <div className="sim">
      <div className="simgrid">
        <figure>
          <canvas ref={ref} width={S} height={S} style={{ width: '100%', imageRendering: 'pixelated', border: '1px solid #d9ccb2' }} role="img" aria-label={`Серпинский уровня ${level}, сетка клеток 1/${2 ** k}`} />
          <figcaption>Синий — фигура (уровень {level}), красные рамки — занятые клетки размера 1/{2 ** k}</figcaption>
        </figure>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="График log N против log(1/s)">
          <line x1={20} x2={W} y1={H - 20} y2={H - 20} stroke="#272720" /><line x1={20} x2={20} y1={0} y2={H - 20} stroke="#272720" />
          {xs.map((x, i) => <circle key={i} cx={X(x)} cy={Y(ys[i])} r={i + 1 === k ? 6 : 4} fill={i + 1 <= level ? '#233D49' : '#96372E'} />)}
          <text x={W - 2} y={H - 6} textAnchor="end" fontSize="11" fontFamily="ui-monospace, monospace" fill="#55544a">log₁₀(1/s)</text>
          <text x={24} y={12} fontSize="11" fontFamily="ui-monospace, monospace" fill="#55544a">log₁₀ N</text>
        </svg>
      </div>
      <div className="controls">
        <Slider label="уровень построения фигуры" value={level} min={1} max={8} step={1} onChange={setLevel} />
        <Slider label="размер клетки 1/2^k, k" value={k} min={1} max={8} step={1} onChange={setK} />
      </div>
      <div className="scroll-x">
        <table className="table">
          <thead><tr><th>k</th><th>клетка</th><th>N</th><th>локальный наклон</th></tr></thead>
          <tbody>{ks.map((kk, i) => <tr key={kk} style={kk === k ? { background: '#f3ead7' } : undefined}>
            <td className="mono">{kk}</td><td className="mono">1/{2 ** kk}</td><td className="mono">{counts[i]}</td>
            <td className="mono">{i === 0 ? '—' : fmt(Math.log2(counts[i] / counts[i - 1]), 3)}{kk > level ? ' (структуры нет)' : ''}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <div className="readout"><span>наклон по клеткам с k ≤ {level}: {fmt(fit, 3)} · теория log 3 / log 2 = {fmt(Math.log(3) / Math.log(2), 3)}</span></div>
      <p className="sim-note">Синие точки — масштабы, где у фигуры есть структура; красные — клетки мельче самой мелкой детали: там каждая занятая клетка делится на 4 занятые, и локальный наклон равен 2.</p>
    </div>
  );
}

/* ---------- Лупа для многомасштабной маски ---------- */
export function MaskZoomSim() {
  const [nT, setNT] = useState(6);
  const [zoomLog, setZoomLog] = useState(0);
  const [c, setC] = useState(1);
  const zoom = 10 ** zoomLog;
  const h = useMemo(() => multiscale(nT, 0.65, 3, Array(nT).fill(0)), [nT]);
  const half = Math.PI / zoom, M = 800, W = 520, H = 200;
  const vals = Array.from({ length: M + 1 }, (_, i) => phaseMask(c - half + (2 * half * i) / M, h, 0.5));
  const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
  const d = vals.map((v, i) => `${i ? 'L' : 'M'}${((i / M) * W).toFixed(1)},${(H - 10 - ((v - lo) / span) * (H - 20)).toFixed(1)}`).join('');
  const topPeriod = (2 * Math.PI) / 3 ** (nT - 1);
  const win = 2 * half; // ширина окна лупы
  return (
    <div className="sim">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Маска под увеличением ${fmt(zoom, 0)}`}>
        <path d={d} fill="none" stroke="#96372E" strokeWidth="1.5" />
        <text x={4} y={14} fontSize="11" fontFamily="ui-monospace, monospace" fill="#55544a">δ(φ) в окне шириной {fmt(win, 4)} рад; вертикаль растянута по окну</text>
      </svg>
      <div className="controls">
        <Slider label="увеличение лупы" value={zoomLog} min={0} max={3.5} step={0.1} onChange={setZoomLog} format={(v) => `×${fmt(10 ** v, 0)}`} />
        <Slider label="центр окна φ, рад" value={c} min={0} max={2 * Math.PI} step={0.01} onChange={setC} format={(v) => fmt(v, 2)} />
        <Slider label="число гармоник" value={nT} min={1} max={9} step={1} onChange={setNT} />
      </div>
      <div className="readout">
        <span>период самой мелкой гармоники 2π/3^{nT - 1} = {fmt(topPeriod, 5)} рад</span>
        <span>{win < topPeriod / 2 ? 'окно меньше половины этого периода — кривая выглядит гладкой' : 'в окне ещё видна рябь гармоник'}</span>
      </div>
      <p className="sim-note">a = 0,65, b = 3, ε = 0,5, θ = 0. Сколько бы гармоник ни было, лупа найдёт масштаб, где конечная сумма гладкая. Только бесконечная сумма (функция Вейерштрасса) осталась бы изломанной при любом увеличении.</p>
    </div>
  );
}

/* ---------- Детектор резонансов ---------- */
const SETS: Record<string, number[]> = {
  '3ⁿ: 1, 3, 9, 27': [1, 3, 9, 27],
  '5ⁿ: 1, 5, 25, 125': [1, 5, 25, 125],
  '2ⁿ: 1, 2, 4, 8, 16': [1, 2, 4, 8, 16],
  '{1, 5, 7} — нечётные, не геометрические': [1, 5, 7],
  '{3, 5, 7}': [3, 5, 7],
  '{1, 7, 49} — нечётные': [1, 7, 49],
};

export function ResonanceSim() {
  const [key, setKey] = useState(Object.keys(SETS)[0]);
  const ks = SETS[key];
  const res = useMemo(() => minimalResonance(ks, 10), [ks]);
  const meas = useMemo(() => tvExponent(ks), [ks]);
  return (
    <div className="sim">
      <label className="ctl">Набор частот гармоник
        <select value={key} onChange={(e) => setKey(e.target.value)}>{Object.keys(SETS).map((k) => <option key={k}>{k}</option>)}</select>
      </label>
      <div className="readout" style={{ marginTop: 10 }}>
        {res ? <>
          <span>один из кратчайших резонансов: {describeResonance(ks, res.q)} (бывают и другие того же веса)</span>
          <span>q = ({res.q.join(', ')}), вес W = Σ|q| = {res.W}</span>
          <span>прогноз: фазовый след порядка ε^{res.W} (нижняя граница порядка)</span>
        </> : <span>резонанса с весом ≤ 10 не найдено</span>}
        <span>измерено: медиана TV(случайные фазы, θ = 0) при ε = 0,2 и 0,4: {meas.tv[0].toExponential(2)} и {meas.tv[1].toExponential(2)}</span>
        <span>наклон log TV / log ε = {fmt(meas.slope, 2)}</span>
      </div>
      <p className="sim-note">Амплитуды 0,65ⁿ, ℓ = 1, 7 наборов случайных фаз, FFT на 2048 точках. Наклон оценён по двум значениям ε, поэтому он приблизительный (±0,1). W — нижняя граница: при сокращении коэффициентов степень может оказаться выше.</p>
    </div>
  );
}
