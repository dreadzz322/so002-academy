// Автопроверка содержания уроков и физики главы III
import { describe, it, expect } from 'vitest';
import { MISSIONS, READY_IDS } from '../src/data/missions';
import { CURRICULUM } from '../src/data/curriculum';
import { SIM_BY_ID } from '../src/components/sims';
import { checkNumeric } from '../src/lib/numeric';
import { c, add, mul, abs, abs2, arg, polar, intensityOfSum, interferenceFormula } from '../src/lib/complex';
import { emptyProgress, recordAnswer, xpOf } from '../src/lib/progress';
import { ringRadius, contourPhase, spectrumMoments } from '../src/lib/optics';
import { multiscale } from '../src/lib/fft';

describe('целостность уроков', () => {
  it('готовы M001–M016, порядок совпадает с картой', () => {
    expect([...READY_IDS]).toEqual(CURRICULUM.slice(0, 16).map((x) => x.id));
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
  it('цепочка всех готовых миссий M001…M016 даёт 400 XP', () => {
    let p = emptyProgress();
    for (const m of MISSIONS) m.questions.forEach((_, i) => { p = recordAnswer(p, m.id, i, true, 0); });
    expect(xpOf(p)).toBe(400);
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
