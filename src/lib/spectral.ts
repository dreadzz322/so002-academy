// Глава V: гармоники, дискретное разложение Фурье «руками», энтропия и TV

/** Среднее по кругу произведения cos(mφ)·cos(nφ) на N равных отсчётах */
export function avgCosProduct(m: number, n: number, N = 360): number {
  let s = 0;
  for (let j = 0; j < N; j++) { const p = (2 * Math.PI * j) / N; s += Math.cos(m * p) * Math.cos(n * p); }
  return s / N;
}

export type Signal = (phi: number) => [number, number]; // значение [Re, Im]

export const SIGNALS: Record<string, { label: string; f: Signal; maxFreq: number }> = {
  cos1: { label: 'cos φ', f: (p) => [Math.cos(p), 0], maxFreq: 1 },
  cos3: { label: 'cos 3φ', f: (p) => [Math.cos(3 * p), 0], maxFreq: 3 },
  mix: { label: 'cos φ + 0,5·sin 2φ', f: (p) => [Math.cos(p) + 0.5 * Math.sin(2 * p), 0], maxFreq: 2 },
  vortex2: { label: 'exp(2iφ) — вихрь ℓ = 2', f: (p) => [Math.cos(2 * p), Math.sin(2 * p)], maxFreq: 2 },
  cos5: { label: 'cos 5φ', f: (p) => [Math.cos(5 * p), 0], maxFreq: 5 },
};

/**
 * Коэффициент c_m ≈ (1/N) Σ g(φ_j)·exp(−imφ_j), φ_j = 2πj/N, j = 0…N−1.
 * Это «проекция» сигнала на гармонику exp(imφ). FFT считает то же самое, только быстро и сразу для всех m.
 */
export function dftCoeff(f: Signal, m: number, N: number): [number, number] {
  let re = 0, im = 0;
  for (let j = 0; j < N; j++) {
    const p = (2 * Math.PI * j) / N;
    const [gr, gi] = f(p);
    const cr = Math.cos(m * p), ci = -Math.sin(m * p); // exp(−imφ)
    re += gr * cr - gi * ci; im += gr * ci + gi * cr;
  }
  return [re / N, im / N];
}

/** Энтропия распределения в битах: S = −Σ P log₂ P (нули пропускаются; P нормируются) */
export function entropyBits(P: number[]): number {
  const s = P.reduce((a, b) => a + b, 0);
  if (s <= 0) return NaN;
  return -P.reduce((acc, p) => (p > 0 ? acc + (p / s) * Math.log2(p / s) : acc), 0) + 0;
}

/** Расстояние полной вариации TV = ½ Σ |P − Q| (оба распределения нормируются) */
export function tvDistance(P: number[], Q: number[]): number {
  const sp = P.reduce((a, b) => a + b, 0), sq = Q.reduce((a, b) => a + b, 0);
  if (sp <= 0 || sq <= 0) return NaN;
  let d = 0;
  for (let i = 0; i < Math.max(P.length, Q.length); i++) d += Math.abs((P[i] ?? 0) / sp - (Q[i] ?? 0) / sq);
  return d / 2;
}
