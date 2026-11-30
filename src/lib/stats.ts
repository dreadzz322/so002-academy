// Глава VIII: доверительные интервалы, счёт фотонов, игрушечная обратная задача

/** ln Γ(x) (приближение Ланцоша), нужно для биномиальных вероятностей */
export function lgamma(x: number): number {
  const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x);
  x -= 1;
  let a = c[0];
  const t = x + g + 0.5;
  for (let i = 1; i < g + 2; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}

/** P(X ≤ k) для X ~ Binomial(n, p) */
export function binomCdf(k: number, n: number, p: number): number {
  if (k < 0) return 0;
  if (k >= n) return 1;
  if (p <= 0) return 1;
  if (p >= 1) return 0;
  let s = 0;
  const lc = lgamma(n + 1);
  for (let i = 0; i <= k; i++) s += Math.exp(lc - lgamma(i + 1) - lgamma(n - i + 1) + i * Math.log(p) + (n - i) * Math.log(1 - p));
  return Math.min(1, s);
}

/** Интервал Уилсона для доли k/n (z = 1,96 — 95%) */
export function wilson(k: number, n: number, z = 1.96): [number, number] {
  const p = k / n, d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d, h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)];
}

/** Точный двусторонний интервал Клоппера–Пирсона (уровень 1 − alpha), находится бисекцией */
export function clopperPearson(k: number, n: number, alpha = 0.05): [number, number] {
  const bis = (f: (p: number) => number) => { let lo = 0, hi = 1; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return (lo + hi) / 2; };
  // нижняя граница: P(X ≥ k | p) = alpha/2; верхняя: P(X ≤ k | p) = alpha/2
  const lower = k === 0 ? 0 : bis((p) => (1 - binomCdf(k - 1, n, p)) - alpha / 2);
  const upper = k === n ? 1 : bis((p) => alpha / 2 - binomCdf(k, n, p));
  return [lower, upper];
}

/** Генератор равномерных и нормальных чисел по seed */
export function rng(seed: number) {
  let s = seed >>> 0;
  const u = () => { s = (s * 1664525 + 1013904223) >>> 0; return (s + 0.5) / 2 ** 32; };
  const normal = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
  return { u, normal };
}

/** Биномиальная выборка: точно при малом n·p, нормальное приближение при большом */
function binomial(n: number, p: number, r: ReturnType<typeof rng>): number {
  if (n <= 0 || p <= 0) return 0;
  if (p >= 1) return n;
  const v = n * p * (1 - p);
  if (v > 25) return Math.max(0, Math.min(n, Math.round(n * p + Math.sqrt(v) * r.normal())));
  let k = 0;
  if (n < 2000) { for (let i = 0; i < n; i++) if (r.u() < p) k++; return k; }
  // редкое событие при большом n: пуассоновское приближение
  const L = Math.exp(-n * p); let q = 1;
  do { k++; q *= r.u(); } while (q > L);
  return Math.min(n, k - 1);
}

/** Мультиномиальный счёт N фотонов по долям P (последовательные биномиальные выборки) */
export function multinomial(P: number[], N: number, seed: number): number[] {
  const r = rng(seed), out: number[] = [];
  let left = N, rest = P.reduce((a, b) => a + b, 0);
  for (const p of P) {
    const k = rest > 0 ? binomial(left, Math.min(1, p / rest), r) : 0;
    out.push(k); left -= k; rest -= p;
  }
  return out;
}

/**
 * Игрушечная обратная задача: сигнал моды-свидетеля I(ψ) = A + B·cos(ψ + s), где s — известный сдвиг.
 * Возвращает правдоподобие (нормированное на максимум) на сетке ψ ∈ [−π, π) для набора измерений с шумом sigma.
 */
export function witnessLikelihood(measurements: { value: number; shift: number }[], A: number, B: number, sigma: number, grid = 721): { psi: number[]; L: number[] } {
  const psi: number[] = [], logL: number[] = [];
  for (let i = 0; i < grid; i++) {
    const p = -Math.PI + (2 * Math.PI * i) / grid;
    psi.push(p);
    logL.push(measurements.reduce((s, m) => s - (m.value - (A + B * Math.cos(p + m.shift))) ** 2 / (2 * sigma * sigma), 0));
  }
  const mx = Math.max(...logL);
  return { psi, L: logL.map((v) => Math.exp(v - mx)) };
}

/** Локальные максимумы правдоподобия выше порога (кандидаты-ответы) */
export function likelihoodPeaks(psi: number[], L: number[], threshold = 0.5): number[] {
  const n = L.length, peaks: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = L[(i - 1 + n) % n], b = L[i], c = L[(i + 1) % n];
    if (b >= a && b > c && b > threshold) peaks.push(psi[i]);
  }
  return peaks;
}
