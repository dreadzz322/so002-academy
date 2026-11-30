// Глава VI: подсчёт клеток, многомасштабная маска, целочисленные резонансы и вес W
import { oamSpectrum, totalVariation, type Harmonic } from './fft';

/**
 * Треугольник Серпинского как «треугольник Паскаля по модулю 2»: клетка (i, j) сетки 2^L × 2^L занята, если (i & j) = 0.
 * Построен до уровня L (дальше — сплошные квадратики). Возвращает число занятых клеток размера 2^−k.
 */
export function sierpinskiBoxes(level: number, k: number): number {
  const n = 2 ** k, shift = Math.max(0, k - level);
  let count = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (((i >> shift) & (j >> shift)) === 0) count++;
  return count;
}

/** Наклон прямой через точки (x, y) методом наименьших квадратов */
export function slope(xs: number[], ys: number[]): number {
  const n = xs.length, mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) { num += (xs[i] - mx) * (ys[i] - my); den += (xs[i] - mx) ** 2; }
  return num / den;
}

/** Размерность графика функции Вейерштрасса в пределе бесконечной суммы (при ab > 1) */
export const weierstrassD = (a: number, b: number) => 2 + Math.log(a) / Math.log(b);

/** Доля верхней гармоники в дисперсии σ² = (ε²/2)·Σ(ab)^(2n), n = 0…N−1 */
export function topHarmonicShare(a: number, b: number, nTerms: number): number {
  let s = 0;
  for (let n = 0; n < nTerms; n++) s += (a * b) ** (2 * n);
  return (a * b) ** (2 * (nTerms - 1)) / s;
}

/** Все целочисленные векторы q длины d с суммой модулей ровно w */
function* vectorsOfWeight(d: number, w: number): Generator<number[]> {
  if (d === 1) { if (w === 0) yield [0]; else { yield [w]; yield [-w]; } return; }
  for (let a = 0; a <= w; a++) {
    for (const rest of vectorsOfWeight(d - 1, w - a)) {
      if (a === 0) yield [0, ...rest];
      else { yield [a, ...rest]; yield [-a, ...rest]; }
    }
  }
}

/**
 * Минимальный вес резонанса W = min Σ|q_n| по ненулевым целым q с Σ q_n·k_n = 0.
 * Возвращает W и одно соотношение (или null, если до maxW не найдено).
 */
export function minimalResonance(ks: number[], maxW = 10): { W: number; q: number[] } | null {
  for (let w = 1; w <= maxW; w++) {
    for (const q of vectorsOfWeight(ks.length, w)) {
      if (q.reduce((s, x, i) => s + x * ks[i], 0) === 0) return { W: w, q };
    }
  }
  return null;
}

/** Запись соотношения «3·k₀ = 1·k₁» человеческим языком: «1 + 1 + 1 = 3» */
export function describeResonance(ks: number[], q: number[]): string {
  const side = (sign: number) => q.flatMap((x, i) => (Math.sign(x) === sign ? Array(Math.abs(x)).fill(ks[i]) : [])).join(' + ');
  return `${side(1)} = ${side(-1)}`;
}

/** Псевдослучайные фазы (детерминированно по seed) */
export function seededPhases(seed: number, n: number): number[] {
  let s = seed >>> 0;
  return Array.from({ length: n }, () => { s = (s * 1664525 + 1013904223) >>> 0; return (s / 2 ** 32) * 2 * Math.PI; });
}

/**
 * Численный показатель: медиана TV(спектр со случайными фазами, спектр с θ = 0) при двух ε,
 * затем наклон log TV / log ε. Амплитуды aⁿ, ℓ = 1.
 */
export function tvExponent(ks: number[], a = 0.65, eps: [number, number] = [0.2, 0.4], trials = 7, N = 2048): { slope: number; tv: [number, number] } {
  const amps = ks.map((_, n) => a ** n);
  const h = (th: number[]): Harmonic[] => ks.map((k, n) => ({ k, amp: amps[n], theta: th[n] }));
  const med = (e: number) => {
    const ref = oamSpectrum(1, h(ks.map(() => 0)), e, N);
    const v = Array.from({ length: trials }, (_, t) => totalVariation(oamSpectrum(1, h(seededPhases(1000 + t, ks.length)), e, N), ref)).sort((x, y) => x - y);
    return v[Math.floor(trials / 2)];
  };
  const t0 = med(eps[0]), t1 = med(eps[1]);
  return { slope: Math.log(t1 / t0) / Math.log(eps[1] / eps[0]), tv: [t0, t1] };
}
