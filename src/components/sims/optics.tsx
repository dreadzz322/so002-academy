// Оптические симуляторы: вихрь, спектр ОУМ (FFT), фракталы и многомасштабная маска, эталоны E03
import { useEffect, useMemo, useRef, useState } from 'react';
import { Slider, fmt } from '../ui';
import { vortexField, windingNumber, phaseColor, intensityColor } from '../../lib/optics';
import { oamSpectrum, multiscale, pOf, convergenceL1, totalVariation, maskRms, phaseMask } from '../../lib/fft';

const asset = (p: string) => import.meta.env.BASE_URL + p;

function useCanvas(draw: (ctx: CanvasRenderingContext2D) => void, deps: unknown[]) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = ref.current?.getContext('2d'); if (c) draw(c); }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return ref;
}

/* ---------- Виртуальный вихрь ---------- */
export function VortexSim() {
  const [ell, setEll] = useState(1);
  const [eps, setEps] = useState(0);
  const size = 180;
  const mask = useMemo(() => multiscale(3, 0.65, 3, [0, 0, 0]), []);
  const field = useMemo(() => vortexField(ell, size, 2.5, mask, eps), [ell, eps, mask]);
  const paint = (kind: 'I' | 'phase') => (ctx: CanvasRenderingContext2D) => {
    const img = ctx.createImageData(size, size);
    for (let i = 0; i < size * size; i++) {
      const [r, g, b] = kind === 'I' ? intensityColor(field.I[i] / field.maxI) : phaseColor(field.phase[i]);
      img.data.set([r, g, b, 255], i * 4);
    }
    ctx.putImageData(img, 0, 0);
    if (kind === 'phase' && ell !== 0) { // центр: фаза не определена
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(size / 2, size / 2, 4, 0, 2 * Math.PI); ctx.stroke();
    }
  };
  const iRef = useCanvas(paint('I'), [field]);
  const pRef = useCanvas(paint('phase'), [field]);
  const w = windingNumber(ell, mask, eps);
  return (
    <div className="sim">
      <div className="simgrid">
        <figure>
          <canvas ref={iRef} width={size} height={size} style={{ width: '100%', imageRendering: 'pixelated' }} aria-label={`Карта интенсивности, ℓ = ${ell}`} role="img" />
          <figcaption>I = |U|² (нормировано на максимум), окно ±2,5w · учебная модель</figcaption>
          <div className="colorbar" style={{ background: 'linear-gradient(90deg,#000004,#57106e,#bc3754,#f98e09,#fcffa4)' }} />
          <div className="row mono" style={{ justifyContent: 'space-between', fontSize: 11 }}><span>0</span><span>макс.</span></div>
        </figure>
        <figure>
          <canvas ref={pRef} width={size} height={size} style={{ width: '100%', imageRendering: 'pixelated' }} aria-label={`Карта фазы, ℓ = ${ell}`} role="img" />
          <figcaption>Фаза arg U по модулю 2π · циклическая шкала (0 и 2π — один цвет)</figcaption>
          <div className="colorbar" style={{ background: 'linear-gradient(90deg,hsl(0,65%,50%),hsl(90,65%,50%),hsl(180,65%,50%),hsl(270,65%,50%),hsl(360,65%,50%))' }} />
          <div className="row mono" style={{ justifyContent: 'space-between', fontSize: 11 }}><span>0</span><span>π</span><span>2π</span></div>
        </figure>
      </div>
      <div className="controls">
        <Slider label="ℓ (топологический заряд)" value={ell} min={-5} max={5} step={1} onChange={setEll} />
        <Slider label="ε маски (3 гармоники 1, 3, 9)" value={eps} min={0} max={1} step={0.05} onChange={setEps} format={(v) => fmt(v, 2) + ' рад'} />
      </div>
      <div className="readout">
        <span>U = A(r)·exp(iℓφ + iδ), A = (r/w)^|ℓ|·exp[−(r/w)²]</span>
        <span>набег фазы по кругу вокруг центра / 2π = {w}</span>
        <span>{ell === 0 ? 'ℓ = 0: в центре яркое пятно, вихря нет' : `ℓ = ${ell}: в центре тёмная точка, фаза там не определена`}</span>
      </div>
      <p className="sim-note">Фазу камера не видит как яркость — её карта здесь построена расчётом. Чистая фазовая маска (ε) меняет карту фазы, но не входную интенсивность: левое изображение при движении ε не меняется. После распространения это уже не так (см. эталоны E03).</p>
    </div>
  );
}

/* ---------- Спектр ОУМ через FFT ---------- */
function seededThetas(seed: number, n: number): number[] {
  let s = seed >>> 0;
  return Array.from({ length: n }, () => { s = (s * 1664525 + 1013904223) >>> 0; return (s / 2 ** 32) * 2 * Math.PI; });
}

export function OamSim() {
  const [ell, setEll] = useState(1);
  const [nT, setNT] = useState(4);
  const [a, setA] = useState(0.65);
  const [b, setB] = useState(3);
  const [eps, setEps] = useState(0.5);
  const [random, setRandom] = useState(false);
  const [seed, setSeed] = useState(2026);
  const [N, setN] = useState(4096);
  const [range, setRange] = useState(30);
  const [logScale, setLog] = useState(true);
  const th = random ? seededThetas(seed, nT) : Array(nT).fill(0);
  const h = useMemo(() => multiscale(nT, a, b, th), [nT, a, b, random, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const spec = useMemo(() => oamSpectrum(ell, h, eps, N), [ell, h, eps, N]);
  const ref0 = useMemo(() => oamSpectrum(ell, multiscale(nT, a, b, Array(nT).fill(0)), eps, N), [ell, nT, a, b, eps, N]);
  const conv = useMemo(() => convergenceL1(ell, h, eps, N), [ell, h, eps, N]);
  const tv = totalVariation(spec, ref0);
  const { rms, gradRms } = maskRms(h, eps);
  const theoryVar = h.reduce((s, x) => s + (eps * x.amp * x.k) ** 2 / 2, 0);
  const maxK = nT ? b ** (nT - 1) : 0;
  const W = 520, H = 200;
  const bars = [];
  const floor = -10;
  for (let q = -range; q <= range; q++) {
    const p = pOf(spec, ell + q);
    const v = logScale ? (p > 0 ? Math.max(0, (Math.log10(p) - floor) / -floor) : 0) : p;
    bars.push({ q, p, v });
  }
  const bw = W / bars.length;
  return (
    <div className="sim">
      <svg viewBox={`0 0 ${W} ${H + 24}`} role="img" aria-label="Азимутальный спектр P_m">
        {bars.map((x, i) => (
          <rect key={x.q} x={i * bw + 0.5} width={Math.max(1, bw - 1)} y={H - x.v * H} height={x.v * H}
            fill={x.q === 0 ? '#96372E' : '#233D49'}><title>{`m − ℓ = ${x.q}: P = ${x.p.toExponential(3)}`}</title></rect>
        ))}
        <line x1={0} x2={W} y1={H} y2={H} stroke="#272720" />
        <g fontSize="11" fontFamily="ui-monospace, monospace" fill="#55544a">
          {[-range, -range / 2, 0, range / 2, range].map((q) => <text key={q} x={(q + range + 0.5) * bw} y={H + 14} textAnchor="middle">{q}</text>)}
          <text x={W} y={H + 24} textAnchor="end" fill="#233D49">m − ℓ</text>
          <text x={2} y={12} fill="#233D49">{logScale ? 'P_m, лог. шкала 10⁻¹⁰…1' : 'P_m, линейная шкала 0…1'}</text>
        </g>
      </svg>
      <div className="controls">
        <Slider label="ℓ" value={ell} min={-3} max={3} step={1} onChange={setEll} />
        <Slider label="число гармоник" value={nT} min={0} max={6} step={1} onChange={setNT} />
        <Slider label="a" value={a} min={0.3} max={0.9} step={0.05} onChange={setA} format={(v) => fmt(v, 2)} />
        <Slider label="b (целое)" value={b} min={2} max={5} step={1} onChange={setB} />
        <Slider label="ε, рад" value={eps} min={0} max={2} step={0.05} onChange={setEps} format={(v) => fmt(v, 2)} />
        <Slider label="показать |m − ℓ| ≤" value={range} min={10} max={300} step={10} onChange={setRange} />
      </div>
      <div className="row">
        <label className="row"><input type="checkbox" checked={random} onChange={(e) => setRandom(e.target.checked)} /> случайные фазы θₙ</label>
        {random && <button className="btn small" onClick={() => setSeed((s) => s + 1)}>новые фазы (seed {seed})</button>}
        <label className="row"><input type="checkbox" checked={logScale} onChange={(e) => setLog(e.target.checked)} /> лог. шкала</label>
        <label className="ctl" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>сетка N
          <select value={N} onChange={(e) => setN(Number(e.target.value))}>{[2048, 4096, 8192].map((v) => <option key={v}>{v}</option>)}</select></label>
      </div>
      <div className="readout" style={{ marginTop: 8 }}>
        <span>ΣP_m = {spec.total.toFixed(12)}</span>
        <span>среднее ⟨m⟩ = {fmt(spec.mean, 6)} (теория: ℓ = {ell})</span>
        <span>σ = {fmt(Math.sqrt(spec.variance), 4)} (теория √((ε²/2)Σ(aⁿbⁿ)²) = {fmt(Math.sqrt(theoryVar), 4)} = RMS δ′ {fmt(gradRms, 4)})</span>
        <span>S = {fmt(spec.entropyBits, 4)} бит · RMS δ = {fmt(rms, 4)} рад</span>
        <span>TV до маски с θ = 0 при тех же a, b, ε: {tv.toExponential(3)}{random ? '' : ' (сама маска и есть эталон)'}</span>
        <span>проверка удвоения сетки N → 2N: L1 = {conv.toExponential(2)}</span>
      </div>
      {(conv > 1e-6 || maxK > N / 8) && (
        <p className="warn" role="alert">Сходимость недостаточна: наибольшая частота {maxK} и ε слишком велики для сетки N = {N}. Увеличь N или уменьши ε, b, число гармоник.</p>
      )}
      <p className="sim-note">Сетка φⱼ = 2πj/N без повторной конечной точки, FFT с нормировкой 1/N. Это азимутальный спектр (сумма по радиальным порядкам), не спектр LG(p, m). Сравни TV при ε = 0,1 и 0,2: при b = 3 он растёт примерно в 2⁴ = 16 раз.</p>
    </div>
  );
}

/* ---------- Фракталы: Кантор, Серпинский и многомасштабная маска ---------- */
export function FractalSim() {
  const [it, setIt] = useState(3);
  const [kind, setKind] = useState<'cantor' | 'sierpinski'>('cantor');
  const W = 320;
  let shapes: JSX.Element[] = [];
  if (kind === 'cantor') {
    for (let level = 0; level <= it; level++) {
      const segs: [number, number][] = [[0, 1]];
      for (let l = 0; l < level; l++) {
        const next: [number, number][] = [];
        for (const [s, e] of segs.splice(0)) { const d = (e - s) / 3; next.push([s, s + d], [e - d, e]); }
        segs.push(...next);
      }
      shapes = shapes.concat(segs.map(([s, e], i) => <rect key={`${level}-${i}`} x={10 + s * (W - 20)} y={10 + level * 22} width={Math.max(0.5, (e - s) * (W - 20))} height={12} fill="#233D49" />));
    }
  } else {
    let tris: [number, number, number][] = [[10, W - 30, W - 20]]; // x слева, y низа, сторона
    for (let l = 0; l < it; l++) {
      tris = tris.flatMap(([x, y, s]) => { const h = s / 2; return [[x, y, h], [x + h, y, h], [x + h / 2, y - (h * Math.sqrt(3)) / 2, h]] as [number, number, number][]; });
    }
    shapes = tris.map(([x, y, s], i) => <polygon key={i} points={`${x},${y} ${x + s},${y} ${x + s / 2},${y - (s * Math.sqrt(3)) / 2}`} fill="#233D49" />);
  }
  const N = kind === 'cantor' ? 2 : 3;
  const scale = kind === 'cantor' ? 1 / 3 : 1 / 2;
  const D = Math.log(N) / Math.log(1 / scale);
  return (
    <div className="sim">
      <div className="row">
        <button className={'btn small' + (kind === 'cantor' ? ' primary' : '')} onClick={() => setKind('cantor')}>Множество Кантора</button>
        <button className={'btn small' + (kind === 'sierpinski' ? ' primary' : '')} onClick={() => setKind('sierpinski')}>Треугольник Серпинского</button>
      </div>
      <svg viewBox={`0 0 ${W} ${kind === 'cantor' ? 10 + (it + 1) * 22 : W - 20}`} role="img" aria-label={`${kind === 'cantor' ? 'Кантор' : 'Серпинский'}, итераций ${it}`}>{shapes}</svg>
      <Slider label="Итераций" value={it} min={0} max={kind === 'cantor' ? 6 : 6} step={1} onChange={setIt} />
      <div className="readout">
        <span>копий на шаге: N = {N}, уменьшение в {kind === 'cantor' ? 3 : 2} раза</span>
        <span>элементов после {it} итераций: {N}^{it} = {N ** it}</span>
        <span>D = log N / log(1/s) = log {N} / log {kind === 'cantor' ? 3 : 2} = {fmt(D, 4)}</span>
      </div>
      <p className="sim-note">Нарисована конечная итерация. Истинный фрактал — предел бесконечного числа шагов; на экране любая картинка заканчивается на размере пикселя.</p>
      <MaskPlot />
    </div>
  );
}

function MaskPlot() {
  const [nT, setNT] = useState(4), [a, setA] = useState(0.65), [b, setB] = useState(3), [eps, setEps] = useState(0.5);
  const h = multiscale(nT, a, b, Array(nT).fill(0));
  const W = 520, H = 160, M = 1200;
  let d = '', maxv = 0.01;
  const vals = Array.from({ length: M + 1 }, (_, i) => { const v = phaseMask((2 * Math.PI * i) / M, h, eps); maxv = Math.max(maxv, Math.abs(v)); return v; });
  vals.forEach((v, i) => { d += `${i ? 'L' : 'M'}${((i / M) * W).toFixed(1)},${(H / 2 - (v / maxv) * (H / 2 - 6)).toFixed(1)}`; });
  const { rms, gradRms } = maskRms(h, eps);
  return (
    <div style={{ marginTop: 14 }}>
      <h3>Многомасштабная маска δ(φ) = ε Σ aⁿ cos(bⁿφ)</h3>
      <svg viewBox={`0 0 ${W} ${H + 16}`} role="img" aria-label="График маски δ(φ)">
        <line x1={0} x2={W} y1={H / 2} y2={H / 2} stroke="#ccc" />
        <path d={d} stroke="#96372E" fill="none" strokeWidth="1.3" />
        <g fontSize="11" fontFamily="ui-monospace, monospace" fill="#55544a">
          <text x={0} y={H + 14}>0</text><text x={W / 2} y={H + 14} textAnchor="middle">π</text><text x={W} y={H + 14} textAnchor="end">2π (φ)</text>
          <text x={2} y={12}>±{fmt(maxv, 2)} рад</text>
        </g>
      </svg>
      <div className="controls">
        <Slider label="гармоник" value={nT} min={1} max={6} step={1} onChange={setNT} />
        <Slider label="a" value={a} min={0.3} max={0.9} step={0.05} onChange={setA} format={(v) => fmt(v, 2)} />
        <Slider label="b" value={b} min={2} max={5} step={1} onChange={setB} />
        <Slider label="ε" value={eps} min={0.05} max={1.5} step={0.05} onChange={setEps} format={(v) => fmt(v, 2)} />
      </div>
      <div className="readout"><span>RMS δ = {fmt(rms, 4)} рад · RMS δ′ = {fmt(gradRms, 3)} · «размерность графика» функции Вейерштрасса в пределе: 2 + ln a / ln b = {a * b > 1 ? fmt(2 + Math.log(a) / Math.log(b), 3) : '— (нужно ab > 1)'}</span></div>
      <p className="sim-note">При бесконечном числе гармоник и ab &gt; 1 график стал бы фракталом (функция Вейерштрасса). Здесь сумма конечна и гладкая: фрактальность лишь имитируется в ограниченном диапазоне масштабов. TV спектров не измеряет фрактальную размерность.</p>
    </div>
  );
}

/* ---------- Лаборатория цилиндрической линзы: статические эталоны E03 ---------- */
export function LensSim() {
  return (
    <div className="sim">
      <div className="notice"><b>Статические эталоны.</b> Это расчётные панели E03 из исследования (численная модель, не измерения). Интерактивный вычислитель распространения здесь ещё не реализован, поэтому картинки не перерисовываются под ползунки.</div>
      <figure><img src={asset('figures/E03/images.png')} alt="E03: изображения без линзы, с линзой 0° и 45° для согласованных, случайных фаз и плотного контроля" loading="lazy" />
        <figcaption>E03 · численная модель · ε = 0,5 рад, одинаковые RMS и ширина спектра ОУМ</figcaption></figure>
      <figure><img src={asset('figures/E03/weak_scaling.png')} alt="E03: зависимость TV от ε для спектра и изображений" loading="lazy" />
        <figcaption>E03 · численная модель · наклон спектра ≈ 4, изображений ≈ 1</figcaption></figure>
      <p className="sim-note">Параметры модели: параксиальное скалярное приближение, λ = 633 нм, w = 0,5 мм, z = z_R, f = z/2 — выбранные, не оборудование. Изображения чувствительны к повороту маски: поворот на 5° даёт TV ≈ 0,03–0,04 без изменения её организации. При ε = 1 камера захватывает лишь ≥ 54% мощности — апертура важна.</p>
    </div>
  );
}
