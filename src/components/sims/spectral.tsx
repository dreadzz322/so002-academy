// Модели главы V: сборка сигнала из гармоник, дискретное разложение Фурье, сравнение распределений
import { useState } from 'react';
import { Slider, fmt } from '../ui';
import { avgCosProduct, SIGNALS, dftCoeff, entropyBits, tvDistance } from '../../lib/spectral';

const W = 520, H = 170;
const plot = (f: (p: number) => number, yMax: number, n = 400) =>
  Array.from({ length: n + 1 }, (_, i) => { const p = (2 * Math.PI * i) / n; return `${i ? 'L' : 'M'}${((i / n) * W).toFixed(1)},${(H / 2 - (f(p) / yMax) * (H / 2 - 8)).toFixed(1)}`; }).join('');

/* ---------- Собери сигнал из гармоник ---------- */
const TARGETS = [[1, 0, 0.5, 0, 0], [0, 0.8, 0, 0, 0.3], [0.6, 0, -0.4, 0, 0.2]];

export function HarmonicsSim() {
  const [a, setA] = useState([0, 0, 0, 0, 0]);
  const [ti, setTi] = useState(0);
  const [cracked, setCracked] = useState(false);
  const [prod, setProd] = useState(false);
  const [m, setM] = useState(1), [n, setN] = useState(3);
  const target = TARGETS[ti];
  const sig = (amps: number[]) => (p: number) => amps.reduce((s, A, k) => s + A * Math.cos((k + 1) * p), 0);
  const fT = sig(target), fU = sig(a);
  let d = 0; const N = 360;
  for (let j = 0; j < N; j++) { const p = (2 * Math.PI * j) / N; d += (fT(p) - fU(p)) ** 2; }
  const rmsDiff = Math.sqrt(d / N);
  // «взлом»: A_k = 2·среднее(f·cos kφ)
  const recovered = [1, 2, 3, 4, 5].map((k) => { let s = 0; for (let j = 0; j < N; j++) { const p = (2 * Math.PI * j) / N; s += fT(p) * Math.cos(k * p); } return (2 * s) / N; });
  return (
    <div className="sim">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Загадочный сигнал и твоя сумма гармоник">
        <line x1={0} x2={W} y1={H / 2} y2={H / 2} stroke="#ddd" />
        <path d={plot(fT, 2)} fill="none" stroke="#bbb" strokeWidth="6" />
        <path d={plot(fU, 2)} fill="none" stroke="#96372E" strokeWidth="2" />
        <text x={4} y={12} fontSize="11" fontFamily="ui-monospace, monospace" fill="#55544a">серый — загадочный сигнал, красный — твоя сумма; φ от 0 до 2π, шкала ±2</text>
      </svg>
      <div className="controls">
        {a.map((v, k) => <Slider key={k} label={`A${k + 1} при cos ${k + 1 === 1 ? '' : k + 1}φ`} value={v} min={-1} max={1} step={0.1} onChange={(x) => setA(a.map((y, j) => (j === k ? x : y)))} format={(x) => fmt(x, 1)} />)}
      </div>
      <div className="readout"><span>RMS расхождения = {fmt(rmsDiff, 3)} {rmsDiff < 0.01 ? '— совпало, сигнал взломан!' : ''}</span></div>
      <div className="row" style={{ margin: '8px 0' }}>
        <button className="btn small" onClick={() => setCracked((v) => !v)}>{cracked ? 'Скрыть ответ' : 'Взломать по формуле A_k = 2·⟨f·cos kφ⟩'}</button>
        <button className="btn small" onClick={() => { setTi((ti + 1) % TARGETS.length); setCracked(false); setA([0, 0, 0, 0, 0]); }}>Другой загадочный сигнал</button>
        <label className="row"><input type="checkbox" checked={prod} onChange={(e) => setProd(e.target.checked)} /> показать произведение cos mφ·cos nφ</label>
      </div>
      {cracked && <div className="readout">{recovered.map((v, k) => <span key={k}>A{k + 1} = 2·⟨f·cos {k + 1}φ⟩ = {fmt(v, 3)}</span>)}</div>}
      {prod && <>
        <div className="controls">
          <Slider label="m" value={m} min={1} max={5} step={1} onChange={setM} />
          <Slider label="n" value={n} min={1} max={5} step={1} onChange={setN} />
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Произведение cos ${m}φ на cos ${n}φ`}>
          <line x1={0} x2={W} y1={H / 2} y2={H / 2} stroke="#bbb" />
          <path d={plot((p) => Math.cos(m * p) * Math.cos(n * p), 1.1)} fill="none" stroke="#233D49" strokeWidth="2" />
          <line x1={0} x2={W} y1={H / 2 - (avgCosProduct(m, n) / 1.1) * (H / 2 - 8)} y2={H / 2 - (avgCosProduct(m, n) / 1.1) * (H / 2 - 8)} stroke="#96372E" strokeDasharray="5 3" strokeWidth="2" />
        </svg>
        <div className="readout"><span>среднее cos {m}φ·cos {n}φ = {fmt(avgCosProduct(m, n), 4)} (красный пунктир) {m === n ? '— одинаковые частоты: 1/2' : '— разные частоты: 0'}</span></div>
      </>}
      <p className="sim-note">Подбирай амплитуды по форме кривой или «взломай» сигнал формулой: усреднение с cos kφ отсеивает все гармоники, кроме k-й.</p>
    </div>
  );
}

/* ---------- Дискретное разложение Фурье ---------- */
export function FourierSim() {
  const [key, setKey] = useState('cos1');
  const [N, setN] = useState(32);
  const s = SIGNALS[key];
  const ms = Array.from({ length: 17 }, (_, i) => i - 8);
  // FFT выдаёт N коэффициентов: m от −N/2 до N/2 − 1; вне этого диапазона дискретный спектр лишь повторяется
  const inRange = (m: number) => m >= -N / 2 && m < N / 2;
  const coeffs = ms.map((m) => ({ m, c: inRange(m) ? dftCoeff(s.f, m, N) : [0, 0] as [number, number] }));
  const aliased = N <= 2 * s.maxFreq;
  const bw = W / ms.length;
  const visible = coeffs.filter(({ c }) => Math.hypot(c[0], c[1]) > 1e-9);
  return (
    <div className="sim">
      <svg viewBox={`0 0 ${W} ${H + 18}`} role="img" aria-label={`Модули коэффициентов Фурье сигнала ${s.label}`}>
        {coeffs.map(({ m, c }, i) => { const v = Math.min(1, Math.hypot(c[0], c[1])); return <g key={m}>
          <rect x={i * bw + 3} width={bw - 6} y={H - v * (H - 10)} height={v * (H - 10)} fill={m === 0 ? '#97703B' : '#233D49'} />
          <text x={i * bw + bw / 2} y={H + 14} textAnchor="middle" fontSize="10" fontFamily="ui-monospace, monospace" fill={inRange(m) ? '#55544a' : '#c9bfa8'}>{m}</text>
        </g>; })}
        <line x1={0} x2={W} y1={H} y2={H} stroke="#272720" />
        <text x={4} y={12} fontSize="11" fontFamily="ui-monospace, monospace" fill="#233D49">|c_m|, шкала 0…1; m от −8 до 8</text>
      </svg>
      <div className="controls">
        <label className="ctl">Сигнал
          <select value={key} onChange={(e) => setKey(e.target.value)}>{Object.entries(SIGNALS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
        </label>
        <label className="ctl">Число точек N
          <select value={N} onChange={(e) => setN(Number(e.target.value))}>{[4, 6, 8, 12, 16, 32, 64].map((v) => <option key={v}>{v}</option>)}</select>
        </label>
      </div>
      <div className="readout">
        {visible.map(({ m, c }) => <span key={m}>c<sub>{m}</sub> = {fmt(c[0], 3)} {Number(c[1].toFixed(3)) < 0 ? '−' : '+'} {fmt(Math.abs(c[1]), 3)}i (|c| = {fmt(Math.hypot(c[0], c[1]), 3)})</span>)}
        <span>Σ|c_m|² по показанным m = {fmt(coeffs.reduce((acc, { c }) => acc + c[0] ** 2 + c[1] ** 2, 0), 4)}</span>
      </div>
      {aliased && <p className="warn" role="alert">Мало точек: N = {N} ≤ 2·{s.maxFreq}. Частоты накладываются (алиасинг), пики стоят не там, где настоящие гармоники.</p>}
      <p className="sim-note">c_m ≈ (1/N)·Σ g(φ_j)·e^(−imφ_j), φ_j = 2πj/N без повторной точки 2π. При N &gt; 2·(наибольшая частота) пики стоят на своих местах. На N точках различимы только m от −N/2 до N/2 − 1 (номера вне диапазона показаны бледно): более высокая частота «складывается» внутрь этого диапазона.</p>
    </div>
  );
}

/* ---------- Сравнение двух распределений: TV и энтропия ---------- */
export function CompareSim() {
  const ms = [-1, 0, 1, 2];
  const [P, setP] = useState([0, 0.5, 0.5, 0]);
  const [Q, setQ] = useState([0, 0.75, 0.25, 0]);
  const sp = P.reduce((a, b) => a + b, 0) || 1, sq = Q.reduce((a, b) => a + b, 0) || 1;
  const bw = W / ms.length;
  const presets: [string, number[], number[]][] = [
    ['одинаковые', [0, 0.5, 0.5, 0], [0, 0.5, 0.5, 0]],
    ['без общих мод', [0, 1, 0, 0], [0, 0, 1, 0]],
    ['пример урока', [0, 0.5, 0.5, 0], [0, 0.75, 0.25, 0]],
    ['4 равные / чистая', [0.25, 0.25, 0.25, 0.25], [0, 0, 1, 0]],
  ];
  return (
    <div className="sim">
      <svg viewBox={`0 0 ${W} ${H + 18}`} role="img" aria-label="Распределения P и Q">
        {ms.map((m, i) => <g key={m}>
          <rect x={i * bw + 10} width={bw / 2 - 12} y={H - (P[i] / sp) * (H - 14)} height={(P[i] / sp) * (H - 14)} fill="#233D49" />
          <rect x={i * bw + bw / 2} width={bw / 2 - 12} y={H - (Q[i] / sq) * (H - 14)} height={(Q[i] / sq) * (H - 14)} fill="#97703B" />
          <text x={i * bw + bw / 2} y={H + 14} textAnchor="middle" fontSize="11" fontFamily="ui-monospace, monospace" fill="#55544a">m = {m}</text>
        </g>)}
        <text x={4} y={12} fontSize="11" fontFamily="ui-monospace, monospace"><tspan fill="#233D49">■ P</tspan> <tspan fill="#97703B">■ Q</tspan></text>
      </svg>
      <div className="controls">
        {ms.map((m, i) => <Slider key={'p' + m} label={`P, m = ${m}`} value={P[i]} min={0} max={1} step={0.05} onChange={(v) => setP(P.map((x, j) => (j === i ? v : x)))} format={(v) => fmt(v, 2)} />)}
        {ms.map((m, i) => <Slider key={'q' + m} label={`Q, m = ${m}`} value={Q[i]} min={0} max={1} step={0.05} onChange={(v) => setQ(Q.map((x, j) => (j === i ? v : x)))} format={(v) => fmt(v, 2)} />)}
      </div>
      <div className="row">{presets.map(([l, p, q]) => <button key={l} className="btn small" onClick={() => { setP(p); setQ(q); }}>{l}</button>)}</div>
      <div className="readout" style={{ marginTop: 8 }}>
        <span>TV(P, Q) = ½Σ|P − Q| = {fmt(tvDistance(P, Q), 3)}</span>
        <span>S(P) = {fmt(entropyBits(P), 3)} бит · S(Q) = {fmt(entropyBits(Q), 3)} бит</span>
      </div>
      <p className="sim-note">Веса автоматически нормируются, чтобы сумма была 1. Наибольшая энтропия для 4 мод — 2 бита (все равны). Энтропия — мера разброса, а не пропускная способность канала.</p>
    </div>
  );
}
