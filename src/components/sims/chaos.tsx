// Учебные модели хаоса: логистическое отображение и система Лоренца
import { useEffect, useMemo, useRef, useState } from 'react';
import { Slider, fmt } from '../ui';
import { iterate, bifurcation, lyapunov, lorenzRK4, LORENZ_CLASSIC } from '../../lib/chaos';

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
      </div>
      <p className="sim-note">Оси x, y, z — это переменные состояния (фазовое пространство), а не координаты в физическом пространстве. Лоренц — учебная модель конвекции; рисунок аттрактора не доказывает хаос в оптическом пучке. Для этого нужна физически мотивированная обратная связь (план E05–E06).</p>
    </div>
  );
}
