// Базовые симуляторы глав I–III
import { useRef, useState, type PointerEvent } from 'react';
import { Slider, fmt, piLabel } from '../ui';

const DEG = Math.PI / 180;

/* ---------- Оси для графиков ---------- */
interface Frame { x0: number; x1: number; y0: number; y1: number; W: number; H: number }
const sx = (f: Frame, x: number) => ((x - f.x0) / (f.x1 - f.x0)) * f.W;
const sy = (f: Frame, y: number) => f.H - ((y - f.y0) / (f.y1 - f.y0)) * f.H;
function pathOf(f: Frame, fn: (x: number) => number, n = 400, from = f.x0, to = f.x1): string {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const x = from + ((to - from) * i) / n, y = fn(x);
    d += `${i ? 'L' : 'M'}${sx(f, x).toFixed(2)},${sy(f, y).toFixed(2)}`;
  }
  return d;
}
function Axes({ f, xTicks, yTicks, xLabel, yLabel, xFmt = String, yFmt = String }: {
  f: Frame; xTicks: number[]; yTicks: number[]; xLabel: string; yLabel: string; xFmt?: (v: number) => string; yFmt?: (v: number) => string;
}) {
  const zx = Math.min(Math.max(0, f.x0), f.x1), zy = Math.min(Math.max(0, f.y0), f.y1);
  return (
    <g fontSize="11" fontFamily="ui-monospace, monospace" fill="#55544a">
      {xTicks.map((t) => <line key={'gx' + t} x1={sx(f, t)} x2={sx(f, t)} y1={0} y2={f.H} stroke="#eee6d6" />)}
      {yTicks.map((t) => <line key={'gy' + t} y1={sy(f, t)} y2={sy(f, t)} x1={0} x2={f.W} stroke="#eee6d6" />)}
      <line x1={0} x2={f.W} y1={sy(f, zy)} y2={sy(f, zy)} stroke="#272720" />
      <line y1={0} y2={f.H} x1={sx(f, zx)} x2={sx(f, zx)} stroke="#272720" />
      {xTicks.map((t) => <text key={'tx' + t} x={sx(f, t)} y={Math.min(f.H - 2, sy(f, zy) + 13)} textAnchor="middle">{xFmt(t)}</text>)}
      {/* верхние метки не подписываем, если они налезают на название оси */}
      {yTicks.map((t) => t !== 0 && sy(f, t) > 22 && <text key={'ty' + t} x={sx(f, zx) + 4} y={sy(f, t) - 3}>{yFmt(t)}</text>)}
      <text x={f.W - 4} y={sy(f, zy) - 6} textAnchor="end" fill="#233D49" fontWeight="bold">{xLabel}</text>
      <text x={sx(f, zx) + 6} y={12} fill="#233D49" fontWeight="bold">{yLabel}</text>
    </g>
  );
}

/* ---------- 1. Угол ---------- */
export function AngleSim({ initial = 90 }: { initial?: number }) {
  const [deg, setDeg] = useState(initial);
  const [labels, setLabels] = useState(true);
  const rad = deg * DEG;
  const pos = ((deg % 360) + 360) % 360;
  const R = 90, c = 120;
  // накопленная дуга рисуется спиралью: каждый оборот чуть дальше от центра
  let arc = '';
  for (let a = 0; a <= deg; a += 2) {
    const rr = 34 + (a / 360) * 14, t = a * DEG;
    arc += `${a ? 'L' : 'M'}${c + rr * Math.cos(t)},${c - rr * Math.sin(t)}`;
  }
  return (
    <div className="sim" aria-label="Симулятор угла">
      <div className="simgrid">
        <svg viewBox="0 0 240 240" role="img" aria-label={`Стрелка под углом ${deg} градусов`}>
          <circle cx={c} cy={c} r={R} fill="none" stroke="#272720" strokeWidth="1.5" />
          <line x1={c - R - 10} x2={c + R + 10} y1={c} y2={c} stroke="#ccc" />
          <line y1={c - R - 10} y2={c + R + 10} x1={c} x2={c} stroke="#ccc" />
          <path d={arc} fill="none" stroke="#97703B" strokeWidth="3" />
          <line x1={c} y1={c} x2={c + R * Math.cos(rad)} y2={c - R * Math.sin(rad)} stroke="#96372E" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx={c} cy={c} r="3.5" fill="#272720" />
          {labels && <g fontSize="11" fontFamily="ui-monospace, monospace" fill="#233D49">
            <text x={c + R + 4} y={c - 4}>0</text><text x={c + 4} y={c - R - 4}>π/2</text>
            <text x={c - R - 16} y={c - 4}>π</text><text x={c + 4} y={c + R + 14}>3π/2</text>
          </g>}
        </svg>
        <div>
          <Slider label="Накопленный угол" value={deg} min={0} max={720} step={1} onChange={setDeg} format={(v) => `${v}°`} />
          <div className="row" style={{ margin: '8px 0' }}>
            {[90, 180, 360, 720].map((v) => <button key={v} className="btn small" onClick={() => setDeg(v)}>{v}°</button>)}
          </div>
          <div className="readout">
            <span>в радианах: {piLabel(rad)} ≈ {fmt(rad, 4)} рад</span>
            <span>оборотов: {fmt(deg / 360, 3)}</span>
            <span>положение стрелки: {pos}° = {piLabel(pos * DEG)} рад</span>
          </div>
          <label className="row" style={{ marginTop: 8 }}><input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} /> подписи</label>
        </div>
      </div>
      <p className="sim-note">Оранжевая спираль — накопленный угол (с каждым оборотом она уходит дальше от центра). Красная стрелка — только текущее положение: при 360° и 720° она смотрит одинаково, но пройденный путь разный.</p>
    </div>
  );
}

/* ---------- 2. Координаты ---------- */
export function CoordinatesSim({ initial = [3, 4] }: { initial?: number[] }) {
  const [p, setP] = useState<[number, number]>([initial[0], initial[1]]);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef(false);
  const S = 26, C = 150; // 1 единица = 26 px, центр
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!drag.current || !svgRef.current) return;
    const pt = svgRef.current.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const m = svgRef.current.getScreenCTM();
    if (!m) return;
    const q = pt.matrixTransform(m.inverse());
    const snap = (v: number) => Math.max(-5, Math.min(5, Math.round(v * 2) / 2));
    setP([snap((q.x - C) / S), snap((C - q.y) / S)]);
  };
  const [x, y] = p;
  const r = Math.hypot(x, y);
  const center = r === 0;
  const phi = Math.atan2(y, x);
  const phi2 = phi < 0 ? phi + 2 * Math.PI : phi;
  return (
    <div className="sim">
      <div className="simgrid">
        <svg ref={svgRef} viewBox="0 0 300 300" style={{ touchAction: 'none' }}
          onPointerMove={move} onPointerUp={() => (drag.current = false)} onPointerLeave={() => (drag.current = false)}
          role="img" aria-label={`Точка с координатами ${x}, ${y}`}>
          {Array.from({ length: 11 }, (_, i) => i - 5).map((k) => (
            <g key={k} stroke={k === 0 ? '#272720' : '#e8dfcc'}>
              <line x1={C + k * S} x2={C + k * S} y1={20} y2={280} />
              <line y1={C - k * S} y2={C - k * S} x1={20} x2={280} />
            </g>
          ))}
          <g fontSize="10" fontFamily="ui-monospace, monospace" fill="#55544a">
            {[-4, -2, 2, 4].map((k) => <text key={k} x={C + k * S} y={C + 13} textAnchor="middle">{k}</text>)}
            {[-4, -2, 2, 4].map((k) => <text key={'y' + k} x={C + 4} y={C - k * S + 3}>{k}</text>)}
            <text x={282} y={C - 5} textAnchor="end" fill="#233D49">x</text><text x={C + 5} y={28} fill="#233D49">y</text>
          </g>
          {!center && <line x1={C} y1={C} x2={C + x * S} y2={C - y * S} stroke="#96372E" strokeWidth="2.5" />}
          <line x1={C + x * S} y1={C} x2={C + x * S} y2={C - y * S} stroke="#97703B" strokeDasharray="4 3" />
          <circle cx={C + x * S} cy={C - y * S} r="9" fill="#233D49" stroke="#fff" strokeWidth="2" style={{ cursor: 'grab' }}
            onPointerDown={(e) => { drag.current = true; (e.target as Element).setPointerCapture?.(e.pointerId); }} />
        </svg>
        <div>
          <div className="controls">
            <label className="ctl">x <input type="number" step={0.5} min={-5} max={5} value={x} onChange={(e) => setP([Number(e.target.value) || 0, y])} /></label>
            <label className="ctl">y <input type="number" step={0.5} min={-5} max={5} value={y} onChange={(e) => setP([x, Number(e.target.value) || 0])} /></label>
          </div>
          <div className="row">
            <button className="btn small" onClick={() => setP([3, 4])}>(3, 4)</button>
            <button className="btn small" onClick={() => setP([0, 2])}>на оси y</button>
            <button className="btn small" onClick={() => setP([0, 0])}>в центр</button>
          </div>
          <div className="readout" style={{ marginTop: 8 }}>
            <span>r = √(x² + y²) = √({fmt(x * x, 2)} + {fmt(y * y, 2)}) = {fmt(r, 3)}</span>
            {center ? <span className="warn">φ не определён: у точки в центре нет направления</span> : <>
              <span>φ = atan2(y, x) = {piLabel(phi)} рад ({fmt(phi / DEG, 1)}°), диапазон (−π, π]</span>
              <span>то же в диапазоне [0, 2π): {piLabel(phi2)} рад</span>
            </>}
          </div>
        </div>
      </div>
      <p className="sim-note">Перетащи синюю точку или введи координаты. Угол считается от положительной оси x против часовой стрелки. Договорённость о диапазоне (−π, π] или [0, 2π) — выбор записи, сама точка от неё не меняется.</p>
    </div>
  );
}

/* ---------- 3. Степени ---------- */
export function PowersSim({ initial = { a: 0.5, b: 3, n: 5 } }: { initial?: { a: number; b: number; n: number } }) {
  const [a, setA] = useState(initial.a), [b, setB] = useState(initial.b), [n, setN] = useState(initial.n);
  const rows = Array.from({ length: n + 1 }, (_, i) => i);
  const maxB = b ** n;
  return (
    <div className="sim">
      <div className="controls">
        <Slider label="b (основание роста)" value={b} min={2} max={5} step={1} onChange={setB} />
        <Slider label="a (множитель убывания)" value={a} min={0.1} max={0.9} step={0.05} onChange={setA} format={(v) => fmt(v, 2)} />
        <Slider label="n (наибольший показатель)" value={n} min={0} max={6} step={1} onChange={setN} />
      </div>
      <div className="scroll-x">
        <table className="table">
          <thead><tr><th>n</th><th>bⁿ</th><th>столбик bⁿ</th><th>aⁿ</th><th>столбик aⁿ</th></tr></thead>
          <tbody>
            {rows.map((i) => (
              <tr key={i}>
                <td className="mono">{i}</td>
                <td className="mono">{b ** i}</td>
                <td style={{ minWidth: 90 }}><div style={{ height: 10, width: `${Math.max(1, (100 * b ** i) / maxB)}%`, background: '#233D49' }} /></td>
                <td className="mono">{fmt(a ** i, 4)}</td>
                <td style={{ minWidth: 90 }}><div style={{ height: 10, width: `${100 * a ** i}%`, background: '#97703B' }} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="sim-note">Столбики bⁿ нормированы на наибольшее значение в таблице (иначе они не поместятся). При a = 0,65 и b = 3 получаются частоты и веса маски E01. Ряд конечен: n ≤ 6 — это не бесконечный фрактал.</p>
    </div>
  );
}

/* ---------- 4. График y = x² ---------- */
export function GraphSim({ initial = { x: 2 } }: { initial?: { x?: number } }) {
  const [x, setX] = useState(initial.x ?? 2);
  const f: Frame = { x0: -3.5, x1: 3.5, y0: -1, y1: 10, W: 320, H: 240 };
  const y = x * x;
  return (
    <div className="sim">
      <div className="simgrid">
        <svg viewBox={`0 0 ${f.W} ${f.H}`} role="img" aria-label={`График y = x², точка x = ${x}`}>
          <Axes f={f} xTicks={[-3, -2, -1, 1, 2, 3]} yTicks={[2, 4, 6, 8]} xLabel="x" yLabel="y" />
          <path d={pathOf(f, (t) => t * t)} fill="none" stroke="#233D49" strokeWidth="2.5" />
          <line x1={sx(f, x)} x2={sx(f, x)} y1={sy(f, 0)} y2={sy(f, y)} stroke="#97703B" strokeDasharray="4 3" />
          <line x1={sx(f, 0)} x2={sx(f, x)} y1={sy(f, y)} y2={sy(f, y)} stroke="#97703B" strokeDasharray="4 3" />
          {y === 4 && <circle cx={sx(f, -x)} cy={sy(f, y)} r="5" fill="none" stroke="#96372E" strokeWidth="2" />}
          <circle cx={sx(f, x)} cy={sy(f, y)} r="6" fill="#96372E" />
        </svg>
        <div>
          <Slider label="x" value={x} min={-3} max={3} step={0.5} onChange={setX} format={(v) => fmt(v, 1)} />
          <div className="readout"><span>y = x² = ({fmt(x, 1)})² = {fmt(y, 2)}</span></div>
          <p className="muted">Найди x на горизонтальной оси, поднимись к кривой, посмотри на вертикальную ось. Попробуй x = −2 и x = 2: выход один и тот же.</p>
        </div>
      </div>
    </div>
  );
}

/* ---------- 5. Синус и косинус как проекции ---------- */
export function SinCosSim() {
  const [deg, setDeg] = useState(30);
  const [trace, setTrace] = useState(true);
  const t = deg * DEG, R = 70, cx = 85, cy = 95;
  const f: Frame = { x0: 0, x1: 2 * Math.PI, y0: -1.2, y1: 1.2, W: 260, H: 190 };
  return (
    <div className="sim">
      <svg viewBox="0 0 460 200" role="img" aria-label={`Угол ${deg} градусов, cos ${fmt(Math.cos(t), 2)}, sin ${fmt(Math.sin(t), 2)}`}>
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="#272720" />
        <line x1={cx - R - 8} x2={cx + R + 8} y1={cy} y2={cy} stroke="#bbb" />
        <line y1={cy - R - 8} y2={cy + R + 8} x1={cx} x2={cx} stroke="#bbb" />
        <line x1={cx} y1={cy} x2={cx + R * Math.cos(t)} y2={cy - R * Math.sin(t)} stroke="#272720" strokeWidth="2.5" />
        <line x1={cx} y1={cy + 3} x2={cx + R * Math.cos(t)} y2={cy + 3} stroke="#96372E" strokeWidth="5" />
        <line x1={cx - 3} y1={cy} x2={cx - 3} y2={cy - R * Math.sin(t)} stroke="#233D49" strokeWidth="5" />
        <text x={cx + R * Math.cos(t) / 2} y={cy + 18} fontSize="12" fill="#96372E" textAnchor="middle">cos</text>
        <text x={cx - 8} y={cy - R * Math.sin(t) / 2} fontSize="12" fill="#233D49" textAnchor="end">sin</text>
        <g transform="translate(190,5)">
          <Axes f={f} xTicks={[Math.PI / 2, Math.PI, 1.5 * Math.PI, 2 * Math.PI]} yTicks={[-1, 1]} xLabel="φ" yLabel="" xFmt={piLabel} />
          {trace && <>
            <path d={pathOf(f, Math.cos, 200, 0, Math.min(t, 2 * Math.PI))} fill="none" stroke="#96372E" strokeWidth="2" />
            <path d={pathOf(f, Math.sin, 200, 0, Math.min(t, 2 * Math.PI))} fill="none" stroke="#233D49" strokeWidth="2" />
          </>}
        </g>
      </svg>
      <Slider label="Угол φ" value={deg} min={0} max={360} step={1} onChange={setDeg} format={(v) => `${v}° = ${piLabel(v * DEG)} рад`} />
      <div className="row" style={{ margin: '6px 0' }}>
        {[0, 90, 180, 270, 360].map((v) => <button key={v} className="btn small" onClick={() => setDeg(v)}>{piLabel(v * DEG)}</button>)}
        <label className="row"><input type="checkbox" checked={trace} onChange={(e) => setTrace(e.target.checked)} /> рисовать волну</label>
      </div>
      <div className="readout">
        <span>cos φ = {fmt(Math.cos(t), 4)} (красная тень на оси x)</span>
        <span>sin φ = {fmt(Math.sin(t), 4)} (синяя тень на оси y)</span>
        <span>cos² + sin² = {fmt(Math.cos(t) ** 2 + Math.sin(t) ** 2, 6)}</span>
      </div>
      <p className="sim-note">Линия означает проекцию стрелки длины 1. После 2π значения повторяются — это периодичность.</p>
    </div>
  );
}

/* ---------- 6. Волна A cos(kx + θ) ---------- */
export function WaveSim() {
  const [A, setA] = useState(1), [k, setK] = useState(1), [th, setTh] = useState(0);
  const f: Frame = { x0: 0, x1: 2 * Math.PI, y0: -2.2, y1: 2.2, W: 520, H: 220 };
  return (
    <div className="sim">
      <svg viewBox={`0 0 ${f.W} ${f.H}`} role="img" aria-label={`Волна с амплитудой ${A}, частотой ${k}, фазой ${fmt(th, 2)}`}>
        <Axes f={f} xTicks={[Math.PI / 2, Math.PI, 1.5 * Math.PI, 2 * Math.PI]} yTicks={[-2, -1, 1, 2]} xLabel="x" yLabel="y" xFmt={piLabel} />
        <path d={pathOf(f, Math.cos)} fill="none" stroke="#bbb" strokeWidth="1.5" strokeDasharray="5 4" />
        <path d={pathOf(f, (x) => A * Math.cos(k * x + th), 600)} fill="none" stroke="#96372E" strokeWidth="2.5" />
      </svg>
      <div className="controls">
        <Slider label="A (амплитуда)" value={A} min={0} max={2} step={0.1} onChange={setA} format={(v) => fmt(v, 1)} />
        <Slider label="k (частота)" value={k} min={1} max={9} step={1} onChange={setK} />
        <Slider label="θ (фаза)" value={th} min={0} max={2 * Math.PI} step={Math.PI / 12} onChange={setTh} format={piLabel} />
      </div>
      <div className="readout">
        <span>y = {fmt(A, 1)}·cos({k}x + {piLabel(th)})</span>
        <span>период T = 2π/k = {piLabel((2 * Math.PI) / k)} ≈ {fmt((2 * Math.PI) / k, 3)}</span>
        <span>сдвиг влево на θ/k ≈ {fmt(th / k, 3)}</span>
      </div>
      <p className="sim-note">Серая пунктирная линия — эталон cos x. Сравни: A меняет высоту, θ сдвигает, k сжимает.</p>
    </div>
  );
}

/* ---------- 7. Секущая и касательная ---------- */
export function SlopeSim() {
  const [x0, setX0] = useState(1), [h, setH] = useState(1);
  const f: Frame = { x0: -1, x1: 3.5, y0: -1, y1: 10, W: 360, H: 240 };
  const y0 = x0 * x0, y1 = (x0 + h) ** 2, m = (y1 - y0) / h;
  return (
    <div className="sim">
      <div className="simgrid">
        <svg viewBox={`0 0 ${f.W} ${f.H}`} role="img" aria-label={`Секущая с наклоном ${fmt(m, 3)}`}>
          <Axes f={f} xTicks={[1, 2, 3]} yTicks={[2, 4, 6, 8]} xLabel="x" yLabel="y" />
          <path d={pathOf(f, (t) => t * t)} fill="none" stroke="#233D49" strokeWidth="2.5" />
          <path d={pathOf(f, (t) => y0 + 2 * x0 * (t - x0), 2)} stroke="#bbb" strokeDasharray="5 4" fill="none" />
          <path d={pathOf(f, (t) => y0 + m * (t - x0), 2)} stroke="#96372E" strokeWidth="2" fill="none" />
          <circle cx={sx(f, x0)} cy={sy(f, y0)} r="5" fill="#272720" />
          <circle cx={sx(f, x0 + h)} cy={sy(f, y1)} r="5" fill="#96372E" />
        </svg>
        <div>
          <Slider label="x" value={x0} min={0} max={2} step={0.5} onChange={setX0} format={(v) => fmt(v, 1)} />
          <Slider label="шаг h" value={h} min={0.01} max={1.5} step={0.01} onChange={setH} format={(v) => fmt(v, 2)} />
          <div className="readout">
            <span>наклон секущей = ({fmt(y1, 4)} − {fmt(y0, 4)}) / {fmt(h, 2)} = {fmt(m, 4)}</span>
            <span>формула: 2x + h = {fmt(2 * x0 + h, 4)}</span>
            <span>предел при h → 0: 2x = {fmt(2 * x0, 2)}</span>
          </div>
        </div>
      </div>
      <p className="sim-note">Красная прямая — секущая через две точки. Серый пунктир — касательная (наклон 2x). Чем меньше h, тем ближе они друг к другу.</p>
    </div>
  );
}

/* ---------- 8. Сумма прямоугольников и RMS ---------- */
export function RmsSim() {
  const [n, setN] = useState(8);
  const [A, setA] = useState(1);
  const f: Frame = { x0: 0, x1: 2.2, y0: -0.2, y1: 2.4, W: 320, H: 200 };
  const dx = 2 / n;
  let sum = 0;
  const rects = Array.from({ length: n }, (_, i) => { const x = i * dx, y = x + dx / 2; sum += y * dx; return { x, y }; });
  // RMS косинуса по N равным отсчётам
  const N = 64;
  let sq = 0, mean = 0;
  for (let j = 0; j < N; j++) { const v = A * Math.cos((2 * Math.PI * j) / N); sq += v * v; mean += v; }
  return (
    <div className="sim">
      <div className="simgrid">
        <div>
          <svg viewBox={`0 0 ${f.W} ${f.H}`} role="img" aria-label={`Площадь под y = x суммой ${n} прямоугольников`}>
            {rects.map((r, i) => <rect key={i} x={sx(f, r.x)} y={sy(f, r.y)} width={sx(f, dx) - sx(f, 0)} height={sy(f, 0) - sy(f, r.y)} fill="#e7d9bd" stroke="#97703B" />)}
            <Axes f={f} xTicks={[1, 2]} yTicks={[1, 2]} xLabel="x" yLabel="y" />
            <path d={pathOf(f, (t) => t, 2, 0, 2)} stroke="#233D49" strokeWidth="2.5" fill="none" />
          </svg>
          <Slider label="Прямоугольников" value={n} min={1} max={40} step={1} onChange={setN} />
          <div className="readout"><span>сумма = {fmt(sum, 4)}; точная площадь ∫₀² x dx = 2</span></div>
        </div>
        <div>
          <Slider label="A в A·cos φ" value={A} min={0} max={2} step={0.1} onChange={setA} format={(v) => fmt(v, 1)} />
          <div className="readout">
            <span>среднее по {N} отсчётам: {fmt(mean / N, 6)}</span>
            <span>RMS = √(среднее квадратов) = {fmt(Math.sqrt(sq / N), 4)}</span>
            <span>A/√2 = {fmt(A / Math.SQRT2, 4)}</span>
          </div>
          <p className="muted">Среднее косинуса равно нулю, а RMS — нет: квадраты не дают плюсам и минусам сократиться.</p>
        </div>
      </div>
      <p className="sim-note">Прямоугольники берут высоту в середине шага; для прямой y = x так получается точная площадь при любом n. Для кривых сумма лишь приближает интеграл.</p>
    </div>
  );
}

/* ---------- 9. Комплексная плоскость ---------- */
export function ComplexSim() {
  const [z, setZ] = useState<[number, number]>([1, 1]);
  const [phi, setPhi] = useState(Math.PI / 4);
  const [showSum, setShowSum] = useState(false);
  const [w, setW] = useState<[number, number]>([1, -2]);
  const S = 40, C = 130;
  const [x, y] = z;
  const mod = Math.hypot(x, y);
  const sum: [number, number] = [x + w[0], y + w[1]];
  return (
    <div className="sim">
      <div className="simgrid">
        <svg viewBox="0 0 260 260" role="img" aria-label={`Комплексное число ${x} + ${y}i`}>
          {[-2, -1, 0, 1, 2].map((k) => <g key={k} stroke={k === 0 ? '#272720' : '#e8dfcc'}>
            <line x1={C + k * S} x2={C + k * S} y1={30} y2={230} /><line y1={C - k * S} y2={C - k * S} x1={30} x2={230} /></g>)}
          <circle cx={C} cy={C} r={S} fill="none" stroke="#97703B" strokeDasharray="4 3" />
          <text x={234} y={C - 5} fontSize="11" fill="#233D49" textAnchor="end">Re</text>
          <text x={C + 5} y={38} fontSize="11" fill="#233D49">Im</text>
          <line x1={C} y1={C} x2={C + x * S} y2={C - y * S} stroke="#96372E" strokeWidth="2.5" />
          <circle cx={C + x * S} cy={C - y * S} r="5" fill="#96372E" />
          <circle cx={C + S * Math.cos(phi)} cy={C - S * Math.sin(phi)} r="5" fill="#233D49" />
          {showSum && <>
            {/* w приставлена к концу z: «хвост к голове» */}
            <line x1={C + x * S} y1={C - y * S} x2={C + sum[0] * S} y2={C - sum[1] * S} stroke="#97703B" strokeWidth="2.5" strokeDasharray="5 3" />
            <line x1={C} y1={C} x2={C + sum[0] * S} y2={C - sum[1] * S} stroke="#2e6b3a" strokeWidth="3" />
            <circle cx={C + sum[0] * S} cy={C - sum[1] * S} r="5" fill="#2e6b3a" />
          </>}
        </svg>
        <div>
          <div className="controls">
            <Slider label="x = Re z" value={x} min={-2} max={2} step={0.5} onChange={(v) => setZ([v, y])} format={(v) => fmt(v, 1)} />
            <Slider label="y = Im z" value={y} min={-2} max={2} step={0.5} onChange={(v) => setZ([x, v])} format={(v) => fmt(v, 1)} />
          </div>
          <button className="btn small" onClick={() => setZ([-y, x])}>умножить на i</button>
          <div className="readout" style={{ marginTop: 8 }}>
            <span>z = {fmt(x, 1)} {y < 0 ? '−' : '+'} {fmt(Math.abs(y), 1)}i</span>
            <span>|z| = √(x² + y²) = {fmt(mod, 3)}</span>
            <span>arg z = {mod === 0 ? 'не определён' : `${piLabel(Math.atan2(y, x))} рад`}</span>
          </div>
          <label className="row" style={{ marginTop: 8 }}><input type="checkbox" checked={showSum} onChange={(e) => setShowSum(e.target.checked)} /> сложить z с w</label>
          {showSum && <>
            <div className="controls">
              <Slider label="Re w" value={w[0]} min={-2} max={2} step={0.5} onChange={(v) => setW([v, w[1]])} format={(v) => fmt(v, 1)} />
              <Slider label="Im w" value={w[1]} min={-2} max={2} step={0.5} onChange={(v) => setW([w[0], v])} format={(v) => fmt(v, 1)} />
            </div>
            <div className="readout"><span>z + w = ({fmt(x, 1)} + {fmt(w[0], 1)}) + i({fmt(y, 1)} + {fmt(w[1], 1)}) = {fmt(sum[0], 1)} {sum[1] < 0 ? '−' : '+'} {fmt(Math.abs(sum[1]), 1)}i</span></div>
          </>}
          <Slider label="φ для exp(iφ)" value={phi} min={0} max={2 * Math.PI} step={Math.PI / 12} onChange={setPhi} format={piLabel} />
          <div className="readout"><span>exp(iφ) = cos φ + i sin φ = {fmt(Math.cos(phi), 3)} + {fmt(Math.sin(phi), 3)}i, модуль 1</span></div>
        </div>
      </div>
      <p className="sim-note">Красная точка — число z. Синяя точка — exp(iφ), она всегда лежит на окружности радиуса 1 (пунктир). Умножение на i поворачивает z на π/2 против часовой стрелки. Сумма (зелёная) — стрелка от начала до конца цепочки «z, затем w».</p>
    </div>
  );
}

/* ---------- 10. Интерференция двух полей ---------- */
export function InterferenceSim() {
  const [A1, setA1] = useState(1), [A2, setA2] = useState(1), [d, setD] = useState(0);
  const I = A1 * A1 + A2 * A2 + 2 * A1 * A2 * Math.cos(d);
  const S = 40, C = 110; // масштаб и центр векторной диаграммы
  const tip1: [number, number] = [A1, 0], tip2: [number, number] = [A1 + A2 * Math.cos(d), A2 * Math.sin(d)];
  const f: Frame = { x0: 0, x1: 2 * Math.PI, y0: 0, y1: 4.4, W: 300, H: 180 };
  const Imax = (A1 + A2) ** 2 || 1;
  // полосы: два наклонных пучка дают разность фаз, растущую вдоль x
  const stripes = Array.from({ length: 120 }, (_, i) => {
    const v = (A1 * A1 + A2 * A2 + 2 * A1 * A2 * Math.cos((i / 120) * 6 * Math.PI + d)) / Imax;
    return `hsl(30, 15%, ${Math.round(8 + 88 * v)}%) ${(i / 120) * 100}%`;
  });
  return (
    <div className="sim">
      <div className="simgrid">
        <svg viewBox="0 0 230 230" role="img" aria-label={`Сложение двух полей, разность фаз ${piLabel(d)}`}>
          <line x1={10} x2={220} y1={C} y2={C} stroke="#ddd" />
          <line x1={C - 80} y1={C} x2={C - 80 + tip1[0] * S} y2={C} stroke="#233D49" strokeWidth="3" />
          <line x1={C - 80 + tip1[0] * S} y1={C} x2={C - 80 + tip2[0] * S} y2={C - tip2[1] * S} stroke="#97703B" strokeWidth="3" />
          <line x1={C - 80} y1={C} x2={C - 80 + tip2[0] * S} y2={C - tip2[1] * S} stroke="#96372E" strokeWidth="2" strokeDasharray="5 3" />
          <g fontSize="11" fontFamily="ui-monospace, monospace">
            <text x={14} y={20} fill="#233D49">U₁ (синяя)</text><text x={14} y={34} fill="#97703B">U₂ (охра)</text><text x={14} y={48} fill="#96372E">U₁ + U₂</text>
          </g>
        </svg>
        <svg viewBox={`0 0 ${f.W} ${f.H}`} role="img" aria-label="Интенсивность в зависимости от разности фаз">
          <Axes f={f} xTicks={[Math.PI / 2, Math.PI, 1.5 * Math.PI, 2 * Math.PI]} yTicks={[1, 2, 3, 4]} xLabel="Δ" yLabel="I" xFmt={piLabel} />
          <path d={pathOf(f, (t) => A1 * A1 + A2 * A2 + 2 * A1 * A2 * Math.cos(t))} fill="none" stroke="#233D49" strokeWidth="2" />
          <circle cx={sx(f, d)} cy={sy(f, I)} r="6" fill="#96372E" />
        </svg>
      </div>
      <div className="controls">
        <Slider label="A₁" value={A1} min={0} max={1} step={0.1} onChange={setA1} format={(v) => fmt(v, 1)} />
        <Slider label="A₂" value={A2} min={0} max={1} step={0.1} onChange={setA2} format={(v) => fmt(v, 1)} />
        <Slider label="разность фаз Δ" value={d} min={0} max={2 * Math.PI} step={Math.PI / 12} onChange={setD} format={piLabel} />
      </div>
      <div className="readout">
        <span>I = A₁² + A₂² + 2A₁A₂ cos Δ = {fmt(A1 * A1, 2)} + {fmt(A2 * A2, 2)} + {fmt(2 * A1 * A2 * Math.cos(d), 3)} = {fmt(I, 3)}</span>
        <span>без интерференции было бы I₁ + I₂ = {fmt(A1 * A1 + A2 * A2, 2)}</span>
      </div>
      <div className="label">Полосы на экране от двух наклонных пучков (сдвиг Δ двигает полосы)</div>
      <div style={{ height: 34, border: '1px solid #d9ccb2', background: `linear-gradient(90deg, ${stripes.join(',')})` }} role="img" aria-label="Интерференционные полосы" />
      <p className="sim-note">Слева — стрелки полей «хвост к голове». Справа — график I(Δ): красная точка — текущее Δ. Учебная модель двух когерентных полей одинаковой поляризации.</p>
    </div>
  );
}

/* ---------- 11. Фазовая маска: невидима в одной плоскости, видна с опорой ---------- */
export function PhaseMaskSim() {
  const [eps, setEps] = useState(1), [k, setK] = useState(3), [ref, setRef] = useState(false);
  const f: Frame = { x0: -3, x1: 3, y0: -0.2, y1: 4.2, W: 520, H: 200 };
  const A = (x: number) => Math.exp(-(x * x) / 2);
  const Phi = (x: number) => eps * Math.cos(k * x);
  const R = 1; // опорная плоская волна с нулевой фазой
  const Iref = (x: number) => A(x) ** 2 + R * R + 2 * A(x) * R * Math.cos(Phi(x));
  const Iref0 = (x: number) => (A(x) + R) ** 2;
  return (
    <div className="sim">
      <svg viewBox={`0 0 ${f.W} ${f.H}`} role="img" aria-label="Интенсивность за фазовой маской">
        <Axes f={f} xTicks={[-2, -1, 1, 2]} yTicks={[1, 2, 3, 4]} xLabel="x" yLabel="I" />
        {ref ? <>
          <path d={pathOf(f, Iref0)} fill="none" stroke="#bbb" strokeWidth="1.5" strokeDasharray="5 4" />
          <path d={pathOf(f, Iref, 800)} fill="none" stroke="#96372E" strokeWidth="2.5" />
        </> : <>
          <path d={pathOf(f, (x) => A(x) ** 2)} fill="none" stroke="#bbb" strokeWidth="5" />
          <path d={pathOf(f, (x) => Math.abs(A(x) * Math.cos(Phi(x)) + 0) ** 2 + (A(x) * Math.sin(Phi(x))) ** 2, 800)} fill="none" stroke="#96372E" strokeWidth="2" />
        </>}
      </svg>
      <svg viewBox={`0 0 ${f.W} 90`} role="img" aria-label="Фаза маски">
        <line x1={0} x2={f.W} y1={45} y2={45} stroke="#ddd" />
        <path d={Array.from({ length: 401 }, (_, i) => { const x = -3 + (6 * i) / 400; return `${i ? 'L' : 'M'}${((i / 400) * f.W).toFixed(1)},${(45 - (Phi(x) / 2) * 40).toFixed(1)}`; }).join('')} fill="none" stroke="#233D49" strokeWidth="1.5" />
        <text x={4} y={12} fontSize="11" fontFamily="ui-monospace, monospace" fill="#233D49">фаза Φ(x) = ε cos(kx), шкала ±2 рад</text>
      </svg>
      <div className="controls">
        <Slider label="сила маски ε, рад" value={eps} min={0} max={2} step={0.1} onChange={setEps} format={(v) => fmt(v, 1)} />
        <Slider label="частота маски k" value={k} min={1} max={9} step={1} onChange={setK} />
      </div>
      <label className="row"><input type="checkbox" checked={ref} onChange={(e) => setRef(e.target.checked)} /> добавить опорную волну R = 1</label>
      <div className="readout" style={{ marginTop: 6 }}>
        {ref
          ? <span>I = A² + R² + 2AR cos Φ — фаза проявилась (пунктир — то же без маски)</span>
          : <span>I = |A·exp(iΦ)|² = A² — красная линия совпадает с серой при любом ε</span>}
      </div>
      <p className="sim-note">Амплитуда A(x) = exp(−x²/2) — учебный профиль пучка. Без опоры маска невидима: камера измеряет только |U|². С опорной волной (или после распространения пучка) фаза превращается в полосы яркости.</p>
    </div>
  );
}
