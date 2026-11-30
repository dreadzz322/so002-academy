// Быстрое преобразование Фурье и азимутальный спектр ОУМ.
// Сетка φ_j = 2πj/N, j = 0…N−1 (без повторной конечной точки), нормировка 1/N.

/** FFT по основанию 2 на месте. re, im — длины N = 2^p. */
export function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  if (n & (n - 1)) throw new Error('N должно быть степенью двойки');
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti;
        re[a] += tr; im[a] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

export interface Harmonic { k: number; amp: number; theta: number }

export function phaseMask(phi: number, harmonics: Harmonic[], eps: number): number {
  let d = 0;
  for (const h of harmonics) d += h.amp * Math.cos(h.k * phi + h.theta);
  return eps * d;
}

export interface Spectrum {
  /** P[m] для m = −N/2 … N/2−1, хранится со смещением N/2 */
  P: Float64Array;
  N: number;
  total: number;
  mean: number;
  variance: number;
  entropyBits: number;
}

/** Спектр мощности c_m функции g(φ) = exp[i(ℓφ + δ(φ))]. */
export function oamSpectrum(ell: number, harmonics: Harmonic[], eps: number, N = 4096): Spectrum {
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let j = 0; j < N; j++) {
    const phi = (2 * Math.PI * j) / N;
    const arg = ell * phi + phaseMask(phi, harmonics, eps);
    re[j] = Math.cos(arg); im[j] = Math.sin(arg);
  }
  fft(re, im);
  const P = new Float64Array(N);
  for (let k = 0; k < N; k++) {
    const m = k < N / 2 ? k : k - N; // отрицательные индексы — во второй половине выхода FFT
    const cr = re[k] / N, ci = im[k] / N;
    P[m + N / 2] = cr * cr + ci * ci;
  }
  let total = 0, mean = 0, ent = 0;
  for (let i = 0; i < N; i++) { const m = i - N / 2; total += P[i]; mean += m * P[i]; if (P[i] > 0) ent -= P[i] * Math.log2(P[i]); }
  let variance = 0;
  for (let i = 0; i < N; i++) { const m = i - N / 2; variance += (m - mean) ** 2 * P[i]; }
  return { P, N, total, mean, variance, entropyBits: ent };
}

export const pOf = (s: Spectrum, m: number) => (Math.abs(m) < s.N / 2 ? s.P[m + s.N / 2] : 0);

/** L1-разница спектров при удвоении сетки: проверка сходимости */
export function convergenceL1(ell: number, h: Harmonic[], eps: number, N: number): number {
  const a = oamSpectrum(ell, h, eps, N), b = oamSpectrum(ell, h, eps, 2 * N);
  let d = 0;
  for (let m = -N / 2; m < N / 2; m++) d += Math.abs(pOf(a, m) - pOf(b, m));
  for (let m = -N; m < -N / 2; m++) d += pOf(b, m);
  for (let m = N / 2; m < N; m++) d += pOf(b, m);
  return d;
}

export function totalVariation(a: Spectrum, b: Spectrum): number {
  const N = Math.max(a.N, b.N);
  let d = 0;
  for (let m = -N / 2; m < N / 2; m++) d += Math.abs(pOf(a, m) - pOf(b, m));
  return d / 2;
}

/** Многомасштабная маска δ = ε Σ aⁿ cos(bⁿφ + θₙ) */
export function multiscale(nTerms: number, a: number, b: number, thetas: number[]): Harmonic[] {
  return Array.from({ length: nTerms }, (_, n) => ({ k: b ** n, amp: a ** n, theta: thetas[n] ?? 0 }));
}

/** RMS фазы и RMS её производной для гармоник с разными целыми частотами */
export function maskRms(h: Harmonic[], eps: number): { rms: number; gradRms: number } {
  let s = 0, g = 0;
  for (const x of h) { s += (eps * x.amp) ** 2 / 2; g += (eps * x.amp * x.k) ** 2 / 2; }
  return { rms: Math.sqrt(s), gradRms: Math.sqrt(g) };
}
