// Модели главы VIII: счётчик фотонов, обратная задача, конструктор петли E05, конструктор предложения
import { useMemo, useState } from 'react';
import { Slider, fmt, piLabel } from '../ui';
import { multinomial, wilson, clopperPearson, witnessLikelihood, likelihoodPeaks, rng } from '../../lib/stats';

const W = 520, H = 190;

/* ---------- Счётчик фотонов и доверительные интервалы ---------- */
const TRUE_P = [0.03, 0.1, 0.74, 0.1, 0.03];
const MODES = [-1, 0, 1, 2, 3];

export function CountingSim() {
  const [logN, setLogN] = useState(2);
  const [seed, setSeed] = useState(1);
  const [k, setK] = useState('256'), [n, setN] = useState('256');
  const N = 10 ** logN;
  const counts = useMemo(() => multinomial(TRUE_P, N, seed), [N, seed]);
  const est = counts.map((c) => c / N);
  const bw = W / MODES.length, Y = (p: number) => H - 10 - p * (H - 20);
  const kk = Math.floor(Number(k)), nn = Math.floor(Number(n));
  const valid = Number.isFinite(kk) && Number.isFinite(nn) && nn > 0 && nn <= 10000 && kk >= 0 && kk <= nn;
  const wl = valid ? wilson(kk, nn) : null, cp = valid ? clopperPearson(kk, nn) : null;
  return (
    <div className="sim">
      <svg viewBox={`0 0 ${W} ${H + 16}`} role="img" aria-label={`Оценки долей по ${N} фотонам`}>
        {MODES.map((m, i) => {
          const p = est[i], err = 2 * Math.sqrt((TRUE_P[i] * (1 - TRUE_P[i])) / N), x = i * bw + bw / 2;
          return <g key={m}>
            <rect x={i * bw + 14} width={bw - 28} y={Y(p)} height={Y(0) - Y(p)} fill="#233D49" opacity="0.85" />
            <line x1={x} x2={x} y1={Y(Math.min(1, p + err))} y2={Y(Math.max(0, p - err))} stroke="#96372E" strokeWidth="2" />
            <line x1={i * bw + 8} x2={(i + 1) * bw - 8} y1={Y(TRUE_P[i])} y2={Y(TRUE_P[i])} stroke="#97703B" strokeDasharray="5 3" strokeWidth="2" />
            <text x={x} y={H + 12} textAnchor="middle" fontSize="11" fontFamily="ui-monospace, monospace" fill="#55544a">m = {m}</text>
          </g>;
        })}
      </svg>
      <div className="controls">
        <Slider label="фотонов N" value={logN} min={2} max={6} step={1} onChange={setLogN} format={(v) => `10^${v} = ${(10 ** v).toLocaleString('ru-RU')}`} />
      </div>
      <button className="btn small" onClick={() => setSeed((s) => s + 1)}>Новая выборка фотонов</button>
      <div className="readout" style={{ marginTop: 6 }}>
        <span>оценка P(m = 1) = {fmt(est[2], 4)} при истинной 0,74; погрешность √(p(1−p)/N) ≈ {fmt(Math.sqrt(0.74 * 0.26 / N), 4)}</span>
        <span>наибольшее отклонение оценки от истины: {fmt(Math.max(...est.map((p, i) => Math.abs(p - TRUE_P[i]))), 4)}</span>
      </div>
      <p className="sim-note">Синие столбики — оценки долей по N фотонам, охристый пунктир — истинный спектр, красные отрезки — ±2 погрешности (примерно 95%). В 100 раз больше фотонов — в 10 раз уже отрезки.</p>
      <div className="label">Калькулятор интервала для «k из n»</div>
      <div className="controls">
        <label className="ctl">k (успехов) <input type="text" inputMode="numeric" value={k} onChange={(e) => setK(e.target.value)} /></label>
        <label className="ctl">n (испытаний, до 10 000) <input type="text" inputMode="numeric" value={n} onChange={(e) => setN(e.target.value)} /></label>
      </div>
      <div className="row">
        <button className="btn small" onClick={() => { setK('256'); setN('256'); }}>256 из 256 (E02)</button>
        <button className="btn small" onClick={() => { setK('271'); setN('300'); }}>271 из 300 (E02b)</button>
      </div>
      <div className="readout" style={{ marginTop: 6 }}>
        {valid && wl && cp ? <>
          <span>доля k/n = {fmt(kk / nn, 4)}</span>
          <span>Уилсон 95%: [{fmt(wl[0], 4)}; {fmt(wl[1], 4)}]</span>
          <span>Клоппер–Пирсон 95% (точный): [{fmt(cp[0], 4)}; {fmt(cp[1], 4)}]</span>
        </> : <span className="warn">Введи целые 0 ≤ k ≤ n ≤ 10 000.</span>}
      </div>
    </div>
  );
}

/* ---------- Игрушечная обратная задача: мода-свидетель и фазовое разнообразие ---------- */
export function InverseSim() {
  const [psi, setPsi] = useState(0.2);
  const [sigma, setSigma] = useState(0.02);
  const [second, setSecond] = useState(false);
  const [seed, setSeed] = useState(7);
  const A = 1, B = 0.95;
  const r = useMemo(() => rng(seed), [seed]);
  const noise = useMemo(() => [r.normal(), r.normal()], [r]);
  const meas = [{ value: A + B * Math.cos(psi) + sigma * noise[0], shift: 0 }];
  if (second) meas.push({ value: A + B * Math.cos(psi + Math.PI / 2) + sigma * noise[1], shift: Math.PI / 2 });
  const { psi: grid, L } = witnessLikelihood(meas, A, B, sigma);
  const peaks = likelihoodPeaks(grid, L, 0.3);
  const X = (p: number) => ((p + Math.PI) / (2 * Math.PI)) * W, Y = (v: number) => H - 10 - v * (H - 25);
  const d = grid.map((p, i) => `${i ? 'L' : 'M'}${X(p).toFixed(1)},${Y(L[i]).toFixed(1)}`).join('');
  return (
    <div className="sim">
      <svg viewBox={`0 0 ${W} ${H + 16}`} role="img" aria-label="Правдоподобие для ψ">
        <line x1={0} x2={W} y1={Y(0)} y2={Y(0)} stroke="#272720" />
        <path d={d} fill="none" stroke="#233D49" strokeWidth="2" />
        <line x1={X(psi)} x2={X(psi)} y1={Y(1.05)} y2={Y(0)} stroke="#2e6b3a" strokeWidth="2" strokeDasharray="4 3" />
        {peaks.map((p) => <circle key={p} cx={X(p)} cy={Y(L[grid.indexOf(p)])} r="5" fill="#96372E" />)}
        <g fontSize="11" fontFamily="ui-monospace, monospace" fill="#55544a">
          <text x={0} y={H + 12}>−π</text><text x={W / 2} y={H + 12} textAnchor="middle">0</text><text x={W} y={H + 12} textAnchor="end">π (ψ)</text>
          <text x={4} y={12}>правдоподобие ψ (синяя), истина (зелёный пунктир), кандидаты (красные)</text>
        </g>
      </svg>
      <div className="controls">
        <Slider label="истинное ψ" value={psi} min={-3.1} max={3.1} step={0.05} onChange={setPsi} format={(v) => fmt(v, 2) + ' рад'} />
        <Slider label="шум σ" value={sigma} min={0.005} max={0.2} step={0.005} onChange={setSigma} format={(v) => fmt(v, 3)} />
      </div>
      <div className="row">
        <label className="row"><input type="checkbox" checked={second} onChange={(e) => setSecond(e.target.checked)} /> второе измерение с известным сдвигом π/2</label>
        <button className="btn small" onClick={() => setSeed((s) => s + 1)}>новый шум</button>
      </div>
      <div className="readout" style={{ marginTop: 6 }}>
        <span>снимок 1: I₁ = A + B cos ψ + шум = {fmt(meas[0].value, 4)}</span>
        {second && <span>снимок 2: I₂ = A + B cos(ψ + π/2) + шум = {fmt(meas[1].value, 4)}</span>}
        <span>кандидатов: {peaks.length} → {peaks.map((p) => piLabel(p)).join('; ')}</span>
        <span>|sin ψ| = {fmt(Math.abs(Math.sin(psi)), 3)} {Math.abs(Math.sin(psi)) < 0.5 ? '— малая чувствительность, близко к 0 или π' : ''}</span>
      </div>
      <p className="sim-note">Учебная модель одной моды-свидетеля: A = 1, B = 0,95 (контраст как в расчётах E02 Claude). Один снимок не различает ψ и −ψ, а около 0 и π пики сливаются в один широкий. Сравнение одного и двух снимков честно только при одинаковом суммарном числе фотонов — здесь это не учтено.</p>
    </div>
  );
}

/* ---------- Конструктор петли E05 ---------- */
type Obs = 'mean' | 'sigma' | 'witness' | 'moments';
type Rule = 'linear' | 'nonlinear' | 'lorenz';

export function LoopDesignSim() {
  const [obs, setObs] = useState<Obs>('mean');
  const [rule, setRule] = useState<Rule>('linear');
  const [vars, setVars] = useState(1);
  const [time, setTime] = useState<'discrete' | 'continuous'>('discrete');
  const [nulls, setNulls] = useState({ period: false, noise: false, drift: false });
  const [checks, setChecks] = useState({ scan: false, lyap: false, repeat: false, delay: false });
  const issues: string[] = [], notes: string[] = [];
  if (obs === 'mean') issues.push('⟨m⟩ для чисто фазовых масок постоянна (= ℓ) — эта наблюдаемая ничего не покажет.');
  if (obs === 'sigma') notes.push('σ фиксирована амплитудами гармоник: она меняется, только если правило меняет амплитуды. Убедись в этом.');
  if (rule === 'linear' && vars === 1) issues.push('Линейное правило с одной переменной хаоса не даёт.');
  if (rule === 'linear' && vars > 1) notes.push('Линейная система тоже не бывает хаотической: нужна нелинейность (в оптике или в правиле).');
  if (rule === 'lorenz') issues.push('Правило подаёт на SLM решение уравнения Лоренца: хаос будет навязан программой, а не рождён петлёй.');
  if (time === 'continuous' && vars < 3) issues.push('Непрерывной автономной системе для хаоса нужно не меньше трёх переменных.');
  if (!nulls.period) issues.push('Не названа нулевая гипотеза «периодический режим».');
  if (!nulls.noise) issues.push('Не названа нулевая гипотеза «шум камеры и лазера».');
  if (!nulls.drift) issues.push('Не названа нулевая гипотеза «медленный дрейф установки».');
  if (!checks.scan) issues.push('Нет скана управляющего параметра (поиск бифуркаций).');
  if (!checks.lyap) issues.push('Нет оценки λ с проверкой суррогатными рядами.');
  if (!checks.repeat) issues.push('Нет проверки повторяемости.');
  if (!checks.delay) notes.push('Учти задержку камеры и модулятора: она добавляет «память» в систему.');
  const sel = (label: string, value: string, set: (v: string) => void, opts: [string, string][]) => (
    <label className="ctl">{label}<select value={value} onChange={(e) => set(e.target.value)}>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
  );
  return (
    <div className="sim">
      <svg viewBox="0 0 520 120" role="img" aria-label="Схема петли: лазер, модулятор, пучок, камера, правило">
        {[['Лазер', 10], ['SLM (маска)', 110], ['Пучок / линза', 220], ['Камера (измерение)', 330], ['Правило G', 440]].map(([t, x]) => (
          <g key={t as string}><rect x={x as number} y={20} width={90} height={40} fill="#fffdf8" stroke="#233D49" /><text x={(x as number) + 45} y={44} textAnchor="middle" fontSize="10" fontFamily="ui-monospace, monospace">{t}</text></g>
        ))}
        {[100, 200, 310, 420].map((x) => <line key={x} x1={x} x2={x + 10} y1={40} y2={40} stroke="#272720" markerEnd="url(#ar)" />)}
        <path d="M485,60 L485,95 L155,95 L155,62" fill="none" stroke="#96372E" strokeWidth="2" markerEnd="url(#ar)" />
        <text x={320} y={110} textAnchor="middle" fontSize="10" fontFamily="ui-monospace, monospace" fill="#96372E">обратная связь: новая маска</text>
        <defs><marker id="ar" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#272720" /></marker></defs>
      </svg>
      <div className="controls">
        {sel('Наблюдаемая', obs, (v) => setObs(v as Obs), [['mean', '⟨m⟩ — средний ОУМ'], ['sigma', 'σ — ширина спектра'], ['witness', 'P(ℓ ± 2) — мода-свидетель'], ['moments', 'моменты изображения после линзы']])}
        {sel('Правило G', rule, (v) => setRule(v as Rule), [['linear', 'линейное'], ['nonlinear', 'нелинейное с усилением'], ['lorenz', 'решение уравнения Лоренца']])}
        {sel('Число переменных состояния', String(vars), (v) => setVars(Number(v)), [['1', '1'], ['2', '2'], ['3', '3 и больше']])}
        {sel('Время', time, (v) => setTime(v as 'discrete' | 'continuous'), [['discrete', 'дискретное (по кадрам)'], ['continuous', 'непрерывное']])}
      </div>
      <div className="row">
        <b>Нулевые гипотезы:</b>
        {([['period', 'период'], ['noise', 'шум'], ['drift', 'дрейф']] as const).map(([k2, t]) => <label key={k2} className="row"><input type="checkbox" checked={nulls[k2]} onChange={(e) => setNulls({ ...nulls, [k2]: e.target.checked })} /> {t}</label>)}
      </div>
      <div className="row" style={{ marginTop: 6 }}>
        <b>Проверки:</b>
        {([['scan', 'скан параметра'], ['lyap', 'λ + суррогаты'], ['repeat', 'повторяемость'], ['delay', 'учтена задержка']] as const).map(([k2, t]) => <label key={k2} className="row"><input type="checkbox" checked={checks[k2]} onChange={(e) => setChecks({ ...checks, [k2]: e.target.checked })} /> {t}</label>)}
      </div>
      <div className="readout" style={{ marginTop: 8 }} role="status">
        {issues.length === 0 ? <span>Слабых мест по чек-листу не найдено. Это проект для обсуждения, а не доказательство хаоса.</span> : issues.map((t) => <span key={t} className="warn">✗ {t}</span>)}
        {notes.map((t) => <span key={t}>! {t}</span>)}
      </div>
      <p className="sim-note">Это чек-лист проектирования, а не расчёт оптики: численной модели оптической петли в проекте пока нет, и сайт её не придумывает.</p>
    </div>
  );
}

/* ---------- Конструктор одностраничного предложения ---------- */
const FIELDS: [string, string][] = [
  ['question', 'Вопрос (одна фраза)'],
  ['known', 'Что известно (литература с DOI)'],
  ['hypothesis', 'Гипотеза (проверяемая)'],
  ['done', 'Что уже сделано (статус: модель / лаборатория)'],
  ['method', 'Метод следующего шага'],
  ['controls', 'Контроли и нулевые гипотезы'],
  ['criteria', 'Критерии успеха и опровержения (до расчёта)'],
  ['repro', 'Воспроизводимость (код, seed, версии, данные)'],
  ['limits', 'Ограничения'],
  ['novelty', 'Новизна (честно)'],
  ['need', 'Что нужно от руководителя или лаборатории'],
];
const KEY = 'so002-proposal-draft';
const EXAMPLE: Record<string, string> = {
  question: 'Можно ли по спектру ОУМ и снимкам после цилиндрической линзы восстановить относительные фазы гармоник многомасштабной фазовой маски?',
  known: 'Измерение спектров вихрей одной цилиндрической линзой: Appl. Opt. 58, 5748 (2019), DOI 10.1364/AO.58.005748. Фазовое разнообразие: Opt. Eng. 21, 215829 (1982), DOI 10.1117/12.7972989.',
  hypothesis: 'Относительная организация фаз гармоник 3ⁿ оставляет в спектре ОУМ след порядка ε⁴ (вес резонанса W = 4), который можно восстановить с фазовым разнообразием.',
  done: 'Численная модель: E01 (спектры), E02 (след ∝ ε⁴), E03 (линза), E02c (составной нуль). Лабораторных данных нет.',
  method: 'E04a: два снимка — без маски и с известной добавочной маской; подгонка ψₙ, ε, a; сравнение при одинаковом числе фотонов.',
  controls: 'Маски со случайными фазами при тех же амплитудах; поворот как мешающий параметр; нулевая гипотеза — один снимок не хуже двух.',
  criteria: 'Успех: доля |ошибка ψ₀| < 0,2 рад не ниже 0,9 (нижняя граница 95%-интервала) при 10⁵ фотонов. Опровержение: медиана ошибки > 0,5 рад при 10⁶.',
  repro: 'Код на Python/NumPy, фиксированные seed, версии библиотек, сохранённые данные и лог.',
  limits: 'Идеализированный шум, нет кросстока мод, апертуры и дефектов SLM; конечная сумма гармоник — не доказанный фрактал.',
  novelty: 'Новизна не установлена; возможная — в резонансной структуре замыкающих фаз и оценке их восстановимости.',
  need: 'Обсуждение постановки; доступ к SLM, лазеру и камере для первой калибровки ℓ = 0, ±1.',
};
// «доказан» с отрицанием «не» (например, «не доказанный фрактал») — честная оговорка, а не опасное слово
export const DANGER = /впервые|(?<!не\s)доказан|доказываем|уникальн|революц|100\s*%|абсолютно точн/i;

function loadDraft(): Record<string, string> {
  try { const v = localStorage.getItem(KEY); return v ? JSON.parse(v) : {}; } catch { return {}; }
}

export function ProposalSim() {
  const [f, setF] = useState<Record<string, string>>(loadDraft);
  const set = (k: string, v: string) => { const n = { ...f, [k]: v.slice(0, 2000) }; setF(n); try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* черновик живёт только в памяти */ } };
  const empty = FIELDS.filter(([k]) => !(f[k] ?? '').trim());
  const danger = FIELDS.filter(([k]) => DANGER.test(f[k] ?? ''));
  const noDoi = (f.known ?? '').trim() && !/doi|10\.\d{4,}\//i.test(f.known ?? '');
  const novelty = (f.novelty ?? '').trim() && !/не установлен/i.test(f.novelty ?? '') && !/поиск/i.test(f.novelty ?? '');
  const md = ['# Исследовательское предложение (черновик)', '', ...FIELDS.flatMap(([k, t]) => [`## ${t}`, (f[k] ?? '').trim() || '—', ''])].join('\n');
  const download = () => {
    const url = URL.createObjectURL(new Blob([md], { type: 'text/markdown;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'proposal.md'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="sim">
      {FIELDS.map(([k, t]) => (
        <label key={k} className="ctl" style={{ marginBottom: 8 }}><span>{t}</span>
          <textarea value={f[k] ?? ''} onChange={(e) => set(k, e.target.value)} style={{ minHeight: 60 }} /></label>
      ))}
      <div className="row">
        <button className="btn small" onClick={() => { setF(EXAMPLE); try { localStorage.setItem(KEY, JSON.stringify(EXAMPLE)); } catch { /* нет хранилища */ } }}>Заполнить примером SO-002</button>
        <button className="btn small" onClick={() => { setF({}); try { localStorage.removeItem(KEY); } catch { /* нет хранилища */ } }}>Очистить</button>
        <button className="btn small primary" onClick={download}>Скачать .md</button>
      </div>
      <div className="readout" style={{ marginTop: 8 }} role="status">
        {empty.length > 0 && <span className="warn">Не заполнено: {empty.map(([, t]) => t).join('; ')}</span>}
        {danger.map(([, t]) => <span key={t} className="warn">Опасная формулировка в разделе «{t}»: «впервые», «доказано», «100%» и т. п. требуют доказательств, которых пока нет.</span>)}
        {noDoi && <span className="warn">В разделе «Что известно» нет DOI — ссылки нужно проверить по первоисточникам.</span>}
        {novelty && <span className="warn">Новизна заявлена без оговорки о поиске литературы.</span>}
        {empty.length === 0 && danger.length === 0 && !noDoi && !novelty && <span>Проверка не нашла пропусков и опасных слов. Перечитай текст сам: проверка не понимает смысла.</span>}
      </div>
      <p className="sim-note">Черновик хранится только в этом браузере и никуда не отправляется. Текст выводится как обычный текст, HTML не исполняется.</p>
    </div>
  );
}
