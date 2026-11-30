// Учебные модели хаоса: логистическое отображение и система Лоренца
import { useEffect, useMemo, useRef, useState } from 'react';
import { Slider, fmt } from '../ui';
import { iterate, bifurcation, lyapunov, lorenzRK4, LORENZ_CLASSIC, fixedPoints, period2, detectPeriod, noisyIterate, lorenzInfo } from '../../lib/chaos';

/* ---------- Паутинная диаграмма ---------- */
export function CobwebSim() {
  const [r, setR] = useState(2);
  const [x0, setX0] = useState(0.2);
  const [steps, setSteps] = useState(20);
  const S = 300, P = (v: number) => 10 + v * (S - 20), Q = (v: number) => S - 10 - v * (S - 20);
  const traj = iterate(r, x0, steps);
  let d = `M${P(traj[0])},${Q(0)}`;
  for (let i = 0; i < steps; i++) d += ` L${P(traj[i])},${Q(traj[i + 1])} L${P(traj[i + 1])},${Q(traj[i + 1])}`;
  const curve = Array.from({ length: 101 }, (_, i) => { const x = i / 100; return `${i ? 'L' : 'M'}${P(x)},${Q(r * x * (1 - x))}`; }).join('');
  const fps = fixedPoints(r), p2 = period2(r), per = detectPeriod(r, x0);
  return (
    <div className="sim">
      <div className="simgrid">
        <svg viewBox={`0 0 ${S} ${S}`} role="img" aria-label={`Паутинная диаграмма при r = ${r}`}>
          <rect x={10} y={10} width={S - 20} height={S - 20} fill="none" stroke="#d9ccb2" />
          <line x1={P(0)} y1={Q(0)} x2={P(1)} y2={Q(1)} stroke="#bbb" strokeDasharray="4 3" />
          <path d={curve} fill="none" stroke="#233D49" strokeWidth="2" />
          <path d={d} fill="none" stroke="#96372E" strokeWidth="1.2" />
          {fps.map((f) => <circle key={f.x} cx={P(f.x)} cy={Q(f.x)} r="5" fill={f.stable ? '#2e6b3a' : '#fff'} stroke="#2e6b3a" strokeWidth="2" />)}
          <g fontSize="10" fontFamily="ui-monospace, monospace" fill="#55544a"><text x={S - 12} y={S - 14} textAnchor="end">xₙ</text><text x={14} y={22}>xₙ₊₁</text></g>
        </svg>
        <div>
          <Slider label="r" value={r} min={0.5} max={4} step={0.01} onChange={setR} format={(v) => fmt(v, 2)} />
          <Slider label="x₀" value={x0} min={0.01} max={0.99} step={0.01} onChange={setX0} format={(v) => fmt(v, 2)} />
          <Slider label="шагов" value={steps} min={1} max={100} step={1} onChange={setSteps} />
          <div className="row" style={{ margin: '6px 0' }}>{[2, 2.8, 3.3, 3.9].map((v) => <button key={v} className="btn small" onClick={() => setR(v)}>r = {String(v).replace('.', ',')}</button>)}</div>
          <div className="readout">
            {fps.map((f) => <span key={f.x}>x* = {fmt(f.x, 4)}: f′ = {fmt(f.deriv, 3)} → {f.stable ? 'устойчива' : 'неустойчива'}</span>)}
            {p2 && <span>цикл периода 2 (формула): {fmt(p2[0], 4)} и {fmt(p2[1], 4)}</span>}
            <span>установившийся период: {per ?? 'не найден до 64 (хаос или очень длинный цикл)'}</span>
          </div>
        </div>
      </div>
      <p className="sim-note">Синяя кривая — f(x) = r·x(1 − x), пунктир — диагональ y = x. Красная ломаная: вверх к кривой (новое значение), вбок к диагонали (подставляем снова). Зелёные кружки — неподвижные точки: закрашенный — устойчивая, пустой — неустойчивая.</p>
    </div>
  );
}

/* ---------- Разбегание траекторий и шум ---------- */
export function DivergenceSim() {
  const [r, setR] = useState(4);
  const [noisy, setNoisy] = useState(false);
  const [noise, setNoise] = useState(0.001);
  const [run, setRun] = useState(1);
  const n = 60, x0 = 0.2137;
  // хаос: две траектории с разницей 1e−10 в начале; шум: два запуска с одинаковым x₀ и разными реализациями шума
  const a = noisy ? noisyIterate(r, x0, n, noise, 100 + run) : iterate(r, x0, n);
  const b = noisy ? noisyIterate(r, x0, n, noise, 200 + run) : iterate(r, x0 + 1e-10, n);
  const logd = a.map((v, i) => Math.log10(Math.max(1e-17, Math.abs(v - b[i]))));
  const { lambda } = lyapunov(r);
  const W = 520, H = 200, X = (i: number) => (i / n) * W, Y = (v: number) => H - 10 - ((v + 17) / 17) * (H - 20);
  const d = logd.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('');
  const theory = noisy || !(lambda > 0) ? '' : Array.from({ length: n + 1 }, (_, i) => { const v = -10 + (lambda * i) / Math.LN10; return v > 0 ? null : `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`; }).filter(Boolean).join('').replace(/^L/, 'M');
  return (
    <div className="sim">
      <svg viewBox={`0 0 ${W} ${H + 14}`} role="img" aria-label="Логарифм разницы двух траекторий">
        {[-15, -10, -5, 0].map((v) => <g key={v}><line x1={0} x2={W} y1={Y(v)} y2={Y(v)} stroke="#eee6d6" /><text x={2} y={Y(v) - 2} fontSize="10" fontFamily="ui-monospace, monospace" fill="#55544a">10^{v}</text></g>)}
        {theory && <path d={theory} fill="none" stroke="#97703B" strokeDasharray="5 3" strokeWidth="1.5" />}
        <path d={d} fill="none" stroke="#96372E" strokeWidth="2" />
        <text x={W} y={H + 12} textAnchor="end" fontSize="10" fontFamily="ui-monospace, monospace" fill="#55544a">шаг n (0…{n})</text>
      </svg>
      <div className="controls">
        <Slider label="r" value={r} min={2.5} max={4} step={0.01} onChange={setR} format={(v) => fmt(v, 2)} />
        {noisy && <Slider label="амплитуда шума, log₁₀" value={Math.log10(noise)} min={-6} max={-1} step={1} onChange={(v) => setNoise(10 ** v)} format={(v) => `10^${v}`} />}
      </div>
      <div className="row">
        <label className="row"><input type="checkbox" checked={noisy} onChange={(e) => setNoisy(e.target.checked)} /> режим «шум»: одинаковый x₀, разный шум</label>
        {noisy && <button className="btn small" onClick={() => setRun((v) => v + 1)}>новые реализации шума</button>}
        {[2.9, 3.9, 4].map((v) => <button key={v} className="btn small" onClick={() => setR(v)}>r = {String(v).replace('.', ',')}</button>)}
      </div>
      <div className="readout" style={{ marginTop: 6 }}>
        <span>{noisy ? `два запуска с одинаковым x₀ = ${x0}, шум ±${noise}` : `две траектории без шума, разница в начале 10⁻¹⁰`}</span>
        <span>показатель Ляпунова λ(r) = {Number.isFinite(lambda) ? fmt(lambda, 3) : '−∞'} {!noisy && lambda > 0 ? `· пунктир: рост 10⁻¹⁰·e^(λn)` : ''}</span>
        <span>разница на шаге {n}: {Math.abs(a[n] - b[n]).toExponential(1)}</span>
      </div>
      <p className="sim-note">Без шума при r = 2,9 разница падает (λ &lt; 0), при r = 4 растёт по прямой в логарифмическом масштабе (λ = ln 2). С шумом траектории расходятся даже при r = 2,9 — но это расхождение даёт шум, а не хаос. Повтор без шума с тем же x₀ всегда даёт ту же траекторию.</p>
    </div>
  );
}

export function LogisticSim() {
  const [r, setR] = useState(2);
  const [x0, setX0] = useState(0.2);
  const [delta, setDelta] = useState(1e-6);
  const steps = 60;
  const t1 = iterate(r, x0, steps), t2 = iterate(r, Math.min(0.999999, x0 + delta), steps);
  const { lambda, zeroDerivativeHits, superstable } = useMemo(() => lyapunov(r, x0), [r, x0]);
  const W = 520, H = 160;
  const line = (t: number[]) => t.map((v, i) => `${i ? 'L' : 'M'}${((i / steps) * W).toFixed(1)},${(H - v * H).toFixed(1)}`).join('');
  const bifRef = useRef<HTMLCanvasElement>(null);
  const pts = useMemo(() => bifurcation(2.4, 4, 520, 400, 80), []);
  useEffect(() => {
    const ctx = bifRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 520, 220);
    ctx.fillStyle = 'rgba(35,61,73,0.35)';
    for (const [rr, x] of pts) ctx.fillRect(((rr - 2.4) / 1.6) * 520, 220 - x * 220, 1, 1);
    if (r >= 2.4) { ctx.strokeStyle = '#96372E'; ctx.lineWidth = 1.5; const X = ((r - 2.4) / 1.6) * 520; ctx.beginPath(); ctx.moveTo(X, 0); ctx.lineTo(X, 220); ctx.stroke(); }
  }, [pts, r]);
  return (
    <div className="sim">
      <svg viewBox={`0 0 ${W} ${H + 16}`} role="img" aria-label={`Две траектории логистического отображения при r = ${r}`}>
        {[0.25, 0.5, 0.75].map((y) => <line key={y} x1={0} x2={W} y1={H - y * H} y2={H - y * H} stroke="#eee6d6" />)}
        <path d={line(t1)} stroke="#233D49" fill="none" strokeWidth="1.8" />
        <path d={line(t2)} stroke="#96372E" fill="none" strokeWidth="1.2" strokeDasharray="4 2" />
        <g fontSize="11" fontFamily="ui-monospace, monospace" fill="#55544a"><text x={2} y={12}>xₙ (0…1)</text><text x={W} y={H + 14} textAnchor="end">шаг n (0…{steps})</text></g>
      </svg>
      <div className="controls">
        <Slider label="r" value={r} min={0} max={4} step={0.01} onChange={setR} format={(v) => fmt(v, 2)} />
        <Slider label="x₀" value={x0} min={0.01} max={0.99} step={0.01} onChange={setX0} format={(v) => fmt(v, 2)} />
        <Slider label="разница стартов, log₁₀" value={Math.log10(delta)} min={-10} max={-2} step={1} onChange={(v) => setDelta(10 ** v)} format={(v) => `10^${v}`} />
      </div>
      <div className="row">{[2, 3.2, 3.5, 3.9].map((v) => <button key={v} className="btn small" onClick={() => setR(v)}>r = {String(v).replace('.', ',')}</button>)}</div>
      <div className="readout" style={{ marginTop: 8 }}>
        <span>x₆₀ = {fmt(t1[steps], 6)} · разница траекторий на шаге 60: {Math.abs(t1[steps] - t2[steps]).toExponential(2)}</span>
        <span>показатель Ляпунова λ ≈ ⟨log|r(1 − 2x)|⟩ = {Number.isFinite(lambda) ? fmt(lambda, 4) : '−∞'} {lambda > 0.01 ? '→ чувствительность к начальным условиям' : '→ траектории сближаются или период'}</span>
        {superstable && <span>траектория пришла в точку, где производная r(1 − 2x) = 0 (при r = 2 это x* = 0,5): теоретически λ = −∞, «сверхустойчивость»</span>}
        {!superstable && zeroDerivativeHits > 0 && <span className="warn">траектория {zeroDerivativeHits} раз попала точно в x = 0,5 (производная 0); эти шаги исключены из среднего</span>}
      </div>
      <h3 style={{ marginTop: 14 }}>Бифуркационная диаграмма</h3>
      <canvas ref={bifRef} width={520} height={220} style={{ width: '100%', border: '1px solid #d9ccb2' }} role="img" aria-label="Бифуркационная диаграмма логистического отображения, r от 2,4 до 4" />
      <div className="row mono" style={{ justifyContent: 'space-between', fontSize: 11 }}><span>r = 2,4</span><span>r = 3,2</span><span>r = 4</span></div>
      <p className="sim-note">Для каждого r первые 400 шагов (переходный процесс) отброшены, показаны следующие 80 значений x. Красная линия — выбранное r. Это учебная модель, не модель нашего пучка: хаос в оптике SO-002 не доказан.</p>
    </div>
  );
}

export function LorenzSim() {
  const [rot, setRot] = useState(0.6);
  const [dt, setDt] = useState(0.005);
  const traj = useMemo(() => lorenzRK4(LORENZ_CLASSIC, [1, 1, 1], dt, Math.round(40 / dt)), [dt]);
  // проверка сходимости: сравнение с шагом dt/2 в момент t = 2
  const check = useMemo(() => {
    const a = lorenzRK4(LORENZ_CLASSIC, [1, 1, 1], dt, Math.round(2 / dt));
    const b = lorenzRK4(LORENZ_CLASSIC, [1, 1, 1], dt / 2, Math.round(4 / dt));
    const pa = a[a.length - 1], pb = b[b.length - 1];
    return Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]);
  }, [dt]);
  const W = 420, H = 360;
  const proj = (p: number[]) => {
    const x = p[0] * Math.cos(rot) - p[1] * Math.sin(rot);
    return [W / 2 + x * 7, H - 20 - p[2] * 6.4];
  };
  const d = traj.filter((_, i) => i % 2 === 0).map((p, i) => { const [X, Y] = proj(p); return `${i ? 'L' : 'M'}${X.toFixed(1)},${Y.toFixed(1)}`; }).join('');
  const axis = (v: number[], label: string) => { const [X, Y] = proj(v), [X0, Y0] = proj([0, 0, 0]); return <g key={label}><line x1={X0} y1={Y0} x2={X} y2={Y} stroke="#97703B" strokeWidth="1.5" /><text x={X} y={Y} fontSize="12" fill="#97703B">{label}</text></g>; };
  return (
    <div className="sim">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Проекция траектории системы Лоренца">
        <path d={d} stroke="#233D49" strokeWidth="0.6" fill="none" />
        {axis([20, 0, 0], 'x')}{axis([0, 20, 0], 'y')}{axis([0, 0, 45], 'z')}
      </svg>
      <div className="controls">
        <Slider label="поворот проекции" value={rot} min={0} max={2 * Math.PI} step={0.05} onChange={setRot} format={(v) => fmt(v, 2) + ' рад'} />
        <Slider label="шаг dt" value={dt} min={0.002} max={0.02} step={0.001} onChange={setDt} format={(v) => fmt(v, 3)} />
      </div>
      <div className="readout">
        <span>σ = 10, ρ = 28, β = 8/3; метод Рунге–Кутты 4-го порядка; t = 0…40</span>
        <span>проверка сходимости: |r(dt) − r(dt/2)| при t = 2: {check.toExponential(2)} {check > 1e-3 ? '(уменьши dt)' : '(сходится)'}</span>
        <span>неподвижные точки C± = (±{fmt(lorenzInfo(LORENZ_CLASSIC).cPlus[0], 3)}; ±{fmt(lorenzInfo(LORENZ_CLASSIC).cPlus[1], 3)}; {fmt(lorenzInfo(LORENZ_CLASSIC).cPlus[2], 0)}) · сжатие объёма σ + 1 + β = {fmt(lorenzInfo(LORENZ_CLASSIC).contraction, 3)}</span>
      </div>
      <p className="sim-note">Оси x, y, z — это переменные состояния (фазовое пространство), а не координаты в физическом пространстве. Лоренц — учебная модель конвекции; рисунок аттрактора не доказывает хаос в оптическом пучке. Для этого нужна физически мотивированная обратная связь (план E05–E06).</p>
    </div>
  );
}
