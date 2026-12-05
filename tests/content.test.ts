// Автопроверка содержания уроков и физики главы III
import { describe, it, expect } from 'vitest';
import { MISSIONS, READY_IDS } from '../src/data/missions';
import { CURRICULUM } from '../src/data/curriculum';
import { SIM_BY_ID } from '../src/components/sims';
import { checkNumeric } from '../src/lib/numeric';
import { c, add, mul, abs, abs2, arg, polar, intensityOfSum, interferenceFormula } from '../src/lib/complex';
import { emptyProgress, recordAnswer, xpOf, levelOf, recordFinal, finalUnlocked, finalSolved, closedChapters, validateImport, syncJson } from '../src/lib/progress';
import { FINALS, FINAL_BY_ID } from '../src/data/finals';
import { clopperPearson, wilson, multinomial, witnessLikelihood, likelihoodPeaks } from '../src/lib/stats';
import { DANGER } from '../src/components/sims/research';
import { ringRadius, contourPhase, spectrumMoments } from '../src/lib/optics';
import { multiscale, oamSpectrum, pOf, totalVariation } from '../src/lib/fft';
import { avgCosProduct, dftCoeff, SIGNALS, entropyBits, tvDistance } from '../src/lib/spectral';
import { fixedPoints, period2, detectPeriod, lyapunov, iterate, noisyIterate, lorenzInfo, LORENZ_CLASSIC, logistic as logisticStep } from '../src/lib/chaos';
import { sierpinskiBoxes, slope, weierstrassD, topHarmonicShare, minimalResonance, describeResonance, tvExponent } from '../src/lib/fractal';

describe('целостность уроков', () => {
  it('готовы все 32 миссии, порядок совпадает с картой', () => {
    expect([...READY_IDS]).toEqual(CURRICULUM.map((x) => x.id));
  });
  it('публичный сайт: в уроках нет упоминания цели вступить в группу', () => {
    const text = JSON.stringify(MISSIONS);
    expect(text).not.toMatch(/вступ(ить|ление) в группу|присоедини/i);
  });
  for (const m of MISSIONS) {
    it(`${m.id}: вопросы корректны, модель существует, слои урока заполнены`, () => {
      expect(SIM_BY_ID[m.simulation.id], `модель ${m.simulation.id}`).toBeTruthy();
      expect(m.questions.length).toBeGreaterThanOrEqual(3);
      expect(m.explanation && m.simpler && m.errors?.length).toBeTruthy();
      const entry = CURRICULUM.find((x) => x.id === m.id)!;
      expect(m.title).toBe(entry.title);
      m.questions.forEach((q) => {
        expect(q.hint && q.hint2 && q.explanation).toBeTruthy();
        if (q.kind === 'numeric') {
          // правильный ответ, записанный по-русски с запятой, должен приниматься
          const typed = String(Number(q.answer.toFixed(6))).replace('.', ',');
          expect(checkNumeric(typed, q.answer, Math.max(q.tolerance, 1e-6), q.unit).correct, `${m.id}: ${q.question}`).toBe(true);
        } else {
          expect(q.correctIndex).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex).toBeLessThan(q.options.length);
        }
      });
    });
  }
});

describe('глава III: комплексные числа и интерференция', () => {
  it('i² = −1, i⁴ = 1, (1 + i)·i = −1 + i', () => {
    const i = c(0, 1);
    // сравнение по значению: в JavaScript 0 и −0 различаются при строгом сравнении
    const ii = mul(i, i);
    expect(ii.re).toBeCloseTo(-1, 15); expect(ii.im).toBeCloseTo(0, 15);
    const i4 = mul(ii, ii);
    expect(i4.re).toBeCloseTo(1, 15); expect(i4.im).toBeCloseTo(0, 15);
    const z = mul(c(1, 1), i);
    expect(z.re).toBeCloseTo(-1, 15); expect(z.im).toBeCloseTo(1, 15);
  });
  it('(2 + i) + (1 − 2i) = 3 − i; |3 + 4i| = 5; arg i = π/2; у нуля аргумента нет', () => {
    expect(add(c(2, 1), c(1, -2))).toEqual({ re: 3, im: -1 });
    expect(abs(c(3, 4))).toBe(5);
    expect(arg(c(0, 1))).toBeCloseTo(Math.PI / 2, 14);
    expect(Number.isNaN(arg(c(0, 0)))).toBe(true);
  });
  it('формула Эйлера: |exp(iφ)| = 1, exp(iπ) = −1, углы складываются', () => {
    for (const phi of [0, 0.7, 2, 5]) expect(abs(polar(1, phi))).toBeCloseTo(1, 14);
    const e = polar(1, Math.PI);
    expect(e.re).toBeCloseTo(-1, 14); expect(e.im).toBeCloseTo(0, 14);
    const prod = mul(polar(1, 0.4), polar(1, 1.1)), direct = polar(1, 1.5);
    expect(prod.re).toBeCloseTo(direct.re, 14); expect(prod.im).toBeCloseTo(direct.im, 14);
  });
  it('формула интерференции совпадает с прямым сложением комплексных полей', () => {
    for (const [a1, a2, d] of [[1, 1, 0], [1, 1, Math.PI], [1, 1, Math.PI / 2], [0.7, 0.3, 2.1], [1, 0.5, Math.PI]])
      expect(intensityOfSum(a1, a2, d)).toBeCloseTo(interferenceFormula(a1, a2, d), 12);
    expect(intensityOfSum(1, 1, 0)).toBeCloseTo(4, 12);
    expect(intensityOfSum(1, 1, Math.PI)).toBeCloseTo(0, 12);
    expect(intensityOfSum(1, 1, Math.PI / 2)).toBeCloseTo(2, 12);
  });
  it('среднее I по всем Δ равно I₁ + I₂ (энергия перераспределяется, а не создаётся)', () => {
    let s = 0; const n = 1000;
    for (let k = 0; k < n; k++) s += intensityOfSum(1, 1, (2 * Math.PI * k) / n);
    expect(s / n).toBeCloseTo(2, 10);
  });
  it('чистая фазовая модуляция: |A·exp(iΦ)|² = A²; с опорой фаза проявляется', () => {
    expect(abs2(polar(0.5, 2))).toBeCloseTo(0.25, 14);
    expect(abs2(add(polar(1, Math.PI), c(1)))).toBeCloseTo(0, 14);
    expect(abs2(add(polar(1, Math.PI / 3), c(1)))).toBeCloseTo(3, 12); // пример из M012
  });
  it('полный курс M001…M032: 800 XP, ранг 7 и «курс пройден» без восьмого уровня', () => {
    let p = emptyProgress();
    for (const m of MISSIONS) m.questions.forEach((_, i) => { p = recordAnswer(p, m.id, i, true, 0); });
    expect(xpOf(p)).toBe(800);
    expect(levelOf(xpOf(p))).toMatchObject({ level: 7, done: true, rank: 'Научный исследователь' });
  });
});

describe('итоговые дела глав', () => {
  it('8 дел, по одному на главу, все вопросы корректны и принимают свой правильный ответ', () => {
    expect(FINALS.map((f) => f.chapter)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    for (const f of FINALS) {
      expect(f.questions.length).toBeGreaterThanOrEqual(4);
      f.questions.forEach((q) => {
        expect(q.hint && q.hint2 && q.explanation).toBeTruthy();
        if (q.kind === 'numeric') {
          const typed = String(Number(q.answer.toFixed(6))).replace('.', ',');
          expect(checkNumeric(typed, q.answer, Math.max(q.tolerance, 1e-6), q.unit).correct, `${f.id}: ${q.question}`).toBe(true);
        } else expect(q.correctIndex).toBeLessThan(q.options.length);
      });
    }
  });
  it('дело открывается только после 4 миссий главы, не даёт XP и ставит печать', () => {
    let p = emptyProgress();
    p = recordFinal(p, 'F1', 0, true, 0);
    expect(p.attempts.F1).toBeUndefined(); // закрыто
    for (const m of MISSIONS.slice(0, 4)) m.questions.forEach((_, i) => { p = recordAnswer(p, m.id, i, true, 0); });
    expect(finalUnlocked(p, 'F1')).toBe(true);
    expect(finalUnlocked(p, 'F2')).toBe(false);
    const xpBefore = xpOf(p);
    FINAL_BY_ID.F1.questions.forEach((_, i) => { p = recordFinal(p, 'F1', i, true, 0); });
    expect(finalSolved(p, 'F1')).toBe(true);
    expect(closedChapters(p)).toEqual([1]);
    expect(xpOf(p)).toBe(xpBefore);
    // экспорт/импорт сохраняет ответы дела
    const r = validateImport(syncJson(p));
    expect(finalSolved(r.progress!, 'F1')).toBe(true);
  });
  it('числа дел: σ двух гармоник, e^3,5, n для 0,3%', () => {
    expect(Math.sqrt(0.125 * (1 + 1.95 ** 2))).toBeCloseTo(0.7748, 3);
    expect(Math.exp(3.5)).toBeCloseTo(33.12, 2);
    expect(minimalResonance([1, 4, 16])!.W).toBe(5);
  });
});

describe('глава VIII: статистика и обратная задача', () => {
  it('Клоппер–Пирсон: 256/256 → нижняя граница 0,025^(1/256) ≈ 0,9857', () => {
    const [lo, hi] = clopperPearson(256, 256);
    expect(lo).toBeCloseTo(0.025 ** (1 / 256), 6);
    expect(hi).toBe(1);
  });
  it('Уилсон для 271/300 совпадает с E02b: [0,865; 0,932]', () => {
    const [lo, hi] = wilson(271, 300);
    expect(lo).toBeCloseTo(0.8646, 3); expect(hi).toBeCloseTo(0.9319, 3);
  });
  it('Клоппер–Пирсон шире Уилсона и накрывает долю', () => {
    const cp = clopperPearson(30, 100), w = wilson(30, 100);
    expect(cp[0]).toBeLessThan(0.3); expect(cp[1]).toBeGreaterThan(0.3);
    expect(cp[1] - cp[0]).toBeGreaterThan(w[1] - w[0]);
  });
  it('мультиномиальный счёт: сумма = N, оценки сходятся как 1/√N', () => {
    const P = [0.03, 0.1, 0.74, 0.1, 0.03];
    for (const N of [100, 10_000, 1_000_000]) expect(multinomial(P, N, 3).reduce((a, b) => a + b, 0)).toBe(N);
    const err = (N: number) => {
      let s = 0; for (let seed = 1; seed <= 40; seed++) s += (multinomial(P, N, seed)[2] / N - 0.74) ** 2;
      return Math.sqrt(s / 40);
    };
    const e4 = err(10_000), e6 = err(1_000_000);
    expect(e4).toBeGreaterThan(0.002); expect(e4).toBeLessThan(0.008); // теория √(0,74·0,26/10⁴) ≈ 0,0044
    expect(e4 / e6).toBeGreaterThan(5); expect(e4 / e6).toBeLessThan(20); // теория 10
  });
  it('проверка предложения: ловит «впервые», «доказано», «100%», но не «не доказанный»', () => {
    expect(DANGER.test('Мы впервые показали')).toBe(true);
    expect(DANGER.test('Доказано, что свет хранит фазу')).toBe(true);
    expect(DANGER.test('работает в 100 % случаев')).toBe(true);
    expect(DANGER.test('конечная сумма — не доказанный фрактал')).toBe(false);
    expect(DANGER.test('новизна не установлена')).toBe(false);
  });
  it('одно измерение даёт два кандидата ±ψ, второе со сдвигом π/2 — один', () => {
    const A = 1, B = 0.95, psi = 1.0, s = 0.01;
    const one = witnessLikelihood([{ value: A + B * Math.cos(psi), shift: 0 }], A, B, s);
    const p1 = likelihoodPeaks(one.psi, one.L, 0.5);
    expect(p1).toHaveLength(2);
    expect(Math.min(...p1.map((p) => Math.abs(p - psi)))).toBeLessThan(0.02);
    expect(Math.min(...p1.map((p) => Math.abs(p + psi)))).toBeLessThan(0.02);
    const two = witnessLikelihood([{ value: A + B * Math.cos(psi), shift: 0 }, { value: A + B * Math.cos(psi + Math.PI / 2), shift: Math.PI / 2 }], A, B, s);
    const p2 = likelihoodPeaks(two.psi, two.L, 0.5);
    expect(p2).toHaveLength(1);
    expect(Math.abs(p2[0] - psi)).toBeLessThan(0.02);
  });
});

describe('глава VII: обратная связь, бифуркации, хаос', () => {
  it('неподвижные точки и устойчивость: r = 2,5 → 0,6 и f′ = −0,5; r = 3,5 неустойчиво', () => {
    const fp = fixedPoints(2.5)[1];
    expect(fp.x).toBeCloseTo(0.6, 12); expect(fp.deriv).toBeCloseTo(-0.5, 12); expect(fp.stable).toBe(true);
    expect(fixedPoints(3.5)[1].stable).toBe(false);
    expect(fixedPoints(0.8)).toHaveLength(1); // при r ≤ 1 только x* = 0
  });
  it('цикл периода 2 при r = 3,2: формула совпадает с итерациями', () => {
    const [lo, hi] = period2(3.2)!;
    expect(hi).toBeCloseTo(0.79946, 4); expect(lo).toBeCloseTo(0.51304, 4);
    expect(logisticStep(3.2, lo)).toBeCloseTo(hi, 12); expect(logisticStep(3.2, hi)).toBeCloseTo(lo, 12);
    expect(detectPeriod(3.2)).toBe(2);
  });
  it('удвоения периода: 1 → 2 → 4 → 8 и период 3 в окне 3,83', () => {
    expect(detectPeriod(2.8)).toBe(1);
    expect(detectPeriod(3.2)).toBe(2);
    expect(detectPeriod(3.5)).toBe(4);
    expect(detectPeriod(3.55)).toBe(8);
    expect(detectPeriod(3.83)).toBe(3);
    expect(detectPeriod(3.9)).toBeNull();
  });
  it('λ: при r = 4 ≈ ln 2, при r = 2,9 < 0; ошибка 1e−10 доходит до ~1 за ≈ 33 шага', () => {
    expect(lyapunov(4, 0.2137).lambda).toBeCloseTo(Math.LN2, 2);
    expect(lyapunov(2.9).lambda).toBeLessThan(0);
    expect(Math.log2(1e10)).toBeCloseTo(33.2, 1);
  });
  it('детерминированность: без шума повтор даёт ту же траекторию, с шумом — другую', () => {
    expect(iterate(3.9, 0.3, 200)).toEqual(iterate(3.9, 0.3, 200));
    const a = noisyIterate(2.9, 0.3, 100, 1e-3, 1), b = noisyIterate(2.9, 0.3, 100, 1e-3, 2);
    expect(Math.abs(a[100] - b[100])).toBeGreaterThan(1e-6);
    expect(noisyIterate(2.9, 0.3, 100, 1e-3, 1)).toEqual(a); // тот же seed — та же реализация
  });
  it('Лоренц: C± = (±√72, ±√72, 27), сжатие σ + 1 + β = 13,667; C± — действительно неподвижные', () => {
    const { cPlus, contraction } = lorenzInfo(LORENZ_CLASSIC);
    expect(cPlus[0]).toBeCloseTo(Math.sqrt(72), 12); expect(cPlus[2]).toBe(27);
    expect(contraction).toBeCloseTo(13.6667, 4);
    const [x, y, z] = cPlus, { sigma, rho, beta } = LORENZ_CLASSIC;
    expect(sigma * (y - x)).toBeCloseTo(0, 12); expect(x * (rho - z) - y).toBeCloseTo(0, 12); expect(x * y - beta * z).toBeCloseTo(0, 10);
  });
});

describe('глава VI: фракталы, размерность, резонансы', () => {
  it('Серпинский: 3^k клеток на масштабах со структурой, ×4 на более мелких', () => {
    for (let k = 1; k <= 4; k++) expect(sierpinskiBoxes(4, k)).toBe(3 ** k);
    expect(sierpinskiBoxes(4, 5)).toBe(81 * 4);
    expect(sierpinskiBoxes(4, 6)).toBe(81 * 16);
    const ks = [1, 2, 3, 4, 5, 6];
    expect(slope(ks.map((k) => k * Math.log(2)), ks.map((k) => Math.log(sierpinskiBoxes(6, k))))).toBeCloseTo(Math.log(3) / Math.log(2), 10);
  });
  it('размерность Вейерштрасса и доля верхней гармоники в σ² (числа урока M023)', () => {
    expect(weierstrassD(0.65, 3)).toBeCloseTo(1.6079, 4);
    expect(weierstrassD(0.5, 3)).toBeCloseTo(1.3691, 4);
    expect(topHarmonicShare(0.65, 3, 6)).toBeCloseTo(0.737, 3);
  });
  it('кратчайший резонанс: W = b + 1 для bⁿ, W = 4 для {1,5,7} и {3,5,7}, W = 8 для {1,7,49}', () => {
    expect(minimalResonance([1, 3, 9, 27, 81, 243])?.W).toBe(4);
    expect(minimalResonance([1, 5, 25, 125])?.W).toBe(6);
    expect(minimalResonance([1, 2, 4, 8, 16])?.W).toBe(3);
    expect(minimalResonance([1, 5, 7])?.W).toBe(4);
    expect(minimalResonance([3, 5, 7])?.W).toBe(4);
    expect(minimalResonance([1, 7, 49])?.W).toBe(8);
    const r = minimalResonance([1, 3])!;
    expect(r.q.reduce((s, x, i) => s + x * [1, 3][i], 0)).toBe(0);
    expect(describeResonance([1, 3], r.q)).toMatch(/1 \+ 1 \+ 1 = 3|3 = 1 \+ 1 \+ 1/);
  });
  it('различные нечётные частоты: W всегда ≥ 4 (перебор наборов)', () => {
    const odd = [1, 3, 5, 7, 9, 11, 13, 15];
    for (let i = 0; i < odd.length; i++) for (let j = i + 1; j < odd.length; j++) for (let k = j + 1; k < odd.length; k++)
      expect(minimalResonance([odd[i], odd[j], odd[k]], 12)!.W).toBeGreaterThanOrEqual(4);
  });
  it('численный наклон TV по ε совпадает с W (±0,15)', () => {
    for (const [ks, W] of [[[1, 3, 9, 27], 4], [[1, 5, 25, 125], 6], [[1, 2, 4, 8, 16], 3], [[1, 5, 7], 4], [[1, 7, 49], 8]] as [number[], number][])
      expect(Math.abs(tvExponent(ks).slope - W), `набор ${ks}`).toBeLessThan(0.15);
  });
  it('поворот не меняет замыкающие фазы ψₙ = θₙ₊₁ − 3θₙ', () => {
    const th = [0.3, 1.7, 4.1, 2.2], alpha = 0.9;
    const rot = th.map((t, n) => t + 3 ** n * alpha);
    for (let n = 0; n < 3; n++) expect(rot[n + 1] - 3 * rot[n]).toBeCloseTo(th[n + 1] - 3 * th[n], 12);
  });
});

describe('глава V: гармоники, Фурье, спектр, энтропия', () => {
  it('ортогональность косинусов', () => {
    expect(avgCosProduct(1, 3)).toBeCloseTo(0, 12);
    expect(avgCosProduct(2, 5)).toBeCloseTo(0, 12);
    expect(avgCosProduct(3, 3)).toBeCloseTo(0.5, 12);
  });
  it('коэффициенты Фурье: cos φ → c₁ = c₋₁ = ½, exp(2iφ) → c₂ = 1', () => {
    expect(dftCoeff(SIGNALS.cos1.f, 1, 32)[0]).toBeCloseTo(0.5, 12);
    expect(dftCoeff(SIGNALS.cos1.f, -1, 32)[0]).toBeCloseTo(0.5, 12);
    expect(Math.hypot(...dftCoeff(SIGNALS.cos1.f, 0, 32))).toBeCloseTo(0, 12);
    expect(dftCoeff(SIGNALS.vortex2.f, 2, 32)[0]).toBeCloseTo(1, 12);
    // действительный сигнал: c₋ₘ = c_m* (сопряжённое)
    const a = dftCoeff(SIGNALS.mix.f, 2, 32), b = dftCoeff(SIGNALS.mix.f, -2, 32);
    expect(a[0]).toBeCloseTo(b[0], 12); expect(a[1]).toBeCloseTo(-b[1], 12);
  });
  it('алиасинг: cos 5φ на 8 точках даёт пики на ±3', () => {
    expect(Math.hypot(...dftCoeff(SIGNALS.cos5.f, 3, 8))).toBeCloseTo(0.5, 12);
    expect(Math.hypot(...dftCoeff(SIGNALS.cos5.f, -3, 8))).toBeCloseTo(0.5, 12);
    expect(Math.hypot(...dftCoeff(SIGNALS.cos5.f, 5, 16))).toBeCloseTo(0.5, 12);
    expect(Math.hypot(...dftCoeff(SIGNALS.cos5.f, 3, 16))).toBeCloseTo(0, 12);
  });
  it('Якоби–Ангер: δ = 0,5·cos 3φ, ℓ = 1 → P₁ = J₀(0,5)², P₄ = P₋₂ = J₁(0,5)², σ = 1,5/√2', () => {
    const J0 = 0.938469807240813, J1 = 0.242268457674874; // табличные значения J₀(0,5), J₁(0,5)
    const s = oamSpectrum(1, [{ k: 3, amp: 1, theta: 0 }], 0.5, 1024);
    expect(pOf(s, 1)).toBeCloseTo(J0 ** 2, 10);
    expect(pOf(s, 4)).toBeCloseTo(J1 ** 2, 10);
    expect(pOf(s, -2)).toBeCloseTo(J1 ** 2, 10);
    expect(Math.sqrt(s.variance)).toBeCloseTo(1.5 / Math.SQRT2, 8);
  });
  it('поворот и отражение маски не меняют спектр (E01)', () => {
    const th = [0.4, 1.9, 3.3, 5.0], k = [1, 3, 9, 27], alpha = 0.77;
    const base = oamSpectrum(1, multiscale(4, 0.65, 3, th), 0.5, 4096);
    const rotated = oamSpectrum(1, multiscale(4, 0.65, 3, th.map((t, i) => t + k[i] * alpha)), 0.5, 4096);
    const reflected = oamSpectrum(1, multiscale(4, 0.65, 3, th.map((t) => Math.PI - t)), 0.5, 4096); // δ(φ) → −δ(−φ)
    expect(totalVariation(base, rotated)).toBeLessThan(1e-12);
    expect(totalVariation(base, reflected)).toBeLessThan(1e-12);
  });
  it('энтропия и TV на примерах урока', () => {
    expect(entropyBits([1])).toBe(0);
    expect(entropyBits([0.25, 0.25, 0.25, 0.25])).toBeCloseTo(2, 12);
    expect(entropyBits([0.75, 0.25])).toBeCloseTo(0.8112781, 6);
    expect(tvDistance([0.5, 0.5], [0.75, 0.25])).toBeCloseTo(0.25, 12);
    expect(tvDistance([1, 0], [0, 1])).toBeCloseTo(1, 12);
  });
});

describe('глава IV: вихри, заряд, ОУМ', () => {
  it('радиус яркого кольца r = w√(|ℓ|/2) совпадает с численным максимумом I(r)', () => {
    for (const ell of [1, 2, 3, -2]) {
      let best = 0, rBest = 0;
      for (let r = 0; r <= 3; r += 1e-4) { const I = r ** (2 * Math.abs(ell)) * Math.exp(-2 * r * r); if (I > best) { best = I; rBest = r; } }
      expect(rBest).toBeCloseTo(ringRadius(ell), 3);
    }
  });
  it('заряд по контуру = ℓ; вне центра — 0; периодическая маска заряд не меняет', () => {
    for (const ell of [-3, -1, 0, 1, 2, 3]) expect(contourPhase(ell, 0, 0, 1).charge).toBe(ell);
    expect(contourPhase(2, 1.2, 0, 0.5).charge).toBe(0);
    expect(contourPhase(1, 0.3, -0.2, 1, multiscale(3, 0.65, 3, [0.4, 1.3, 2.2]), 0.8).charge).toBe(1);
  });
  it('развёрнутая фаза непрерывна, свёрнутая — в [0, 2π)', () => {
    const d = contourPhase(2, 0, 0, 1);
    d.wrapped.forEach((v) => { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(2 * Math.PI); });
    for (let i = 1; i < d.unwrapped.length; i++) expect(Math.abs(d.unwrapped[i] - d.unwrapped[i - 1])).toBeLessThan(Math.PI);
  });
  it('моменты спектра: пример M015 и E01 (⟨m⟩ = ℓ при маске)', () => {
    const s = spectrumMoments({ [-1]: 0.25, 1: 0.75 });
    expect(s.mean).toBeCloseTo(0.5, 12);
    expect(s.sigma).toBeCloseTo(Math.sqrt(0.75), 12);
    expect(spectrumMoments({ 0: 0.5, 2: 0.5 }).sigma).toBeCloseTo(1, 12);
    expect(spectrumMoments({ 2: 1 }).sigma).toBe(0);
  });
});
