// Учебные динамические модели: логистическое отображение и система Лоренца.
// Это не доказательство хаоса в оптическом пучке.

export const logistic = (r: number, x: number) => r * x * (1 - x);

export function iterate(r: number, x0: number, n: number): number[] {
  const out = [x0];
  let x = x0;
  for (let i = 0; i < n; i++) { x = logistic(r, x); out.push(x); }
  return out;
}

/** Точки бифуркационной диаграммы: отбрасываем переходный процесс transient, затем берём keep значений */
export function bifurcation(rMin: number, rMax: number, steps: number, transient = 500, keep = 120, x0 = 0.2): [number, number][] {
  const pts: [number, number][] = [];
  for (let s = 0; s < steps; s++) {
    const r = rMin + ((rMax - rMin) * s) / (steps - 1);
    let x = x0;
    for (let i = 0; i < transient; i++) x = logistic(r, x);
    for (let i = 0; i < keep; i++) { x = logistic(r, x); pts.push([r, x]); }
  }
  return pts;
}

/**
 * Показатель Ляпунова λ ≈ среднее log|r(1−2x)|.
 * Если производная точно равна нулю (x = 0,5), log даёт −∞: такие шаги считаем отдельно
 * и не включаем в среднее, о чём сообщаем в zeroDerivativeHits.
 */
export function lyapunov(r: number, x0 = 0.2, transient = 1000, n = 20000): { lambda: number; zeroDerivativeHits: number; superstable: boolean } {
  let x = x0;
  for (let i = 0; i < transient; i++) x = logistic(r, x);
  let sum = 0, cnt = 0, zero = 0, tiny = 0;
  for (let i = 0; i < n; i++) {
    const d = Math.abs(r * (1 - 2 * x));
    if (d === 0) zero++; else { sum += Math.log(d); cnt++; if (d < 1e-6) tiny++; }
    x = logistic(r, x);
  }
  // траектория застряла там, где производная ≈ 0 (например, r = 2, x* = 0,5): теоретически λ = −∞
  const superstable = zero + tiny > n / 2;
  return { lambda: superstable ? -Infinity : cnt ? sum / cnt : -Infinity, zeroDerivativeHits: zero, superstable };
}

/** Неподвижные точки логистического отображения и производная в них: f′(x) = r(1 − 2x) */
export function fixedPoints(r: number): { x: number; deriv: number; stable: boolean }[] {
  const pts = [0];
  if (r > 1) pts.push(1 - 1 / r);
  return pts.map((x) => { const deriv = r * (1 - 2 * x); return { x, deriv, stable: Math.abs(deriv) < 1 }; });
}

/** Цикл периода 2 (существует при r > 3): x = [(r + 1) ± √((r + 1)(r − 3))] / (2r) */
export function period2(r: number): [number, number] | null {
  if (r <= 3) return null;
  const s = Math.sqrt((r + 1) * (r - 3));
  return [(r + 1 - s) / (2 * r), (r + 1 + s) / (2 * r)];
}

/** Наименьший период установившегося режима (до maxP), или null — если цикл не найден (хаос или длинный период) */
export function detectPeriod(r: number, x0 = 0.2, maxP = 64, tol = 1e-6): number | null {
  let x = x0;
  for (let i = 0; i < 5000; i++) x = logistic(r, x);
  const orbit = [x];
  for (let i = 0; i < maxP; i++) { x = logistic(r, x); orbit.push(x); }
  for (let p = 1; p <= maxP; p++) if (Math.abs(orbit[p] - orbit[0]) < tol) return p;
  return null;
}

/** Генератор псевдослучайных чисел (детерминированный по seed), нормальное распределение по Боксу–Мюллеру */
export function gaussianRng(seed: number): () => number {
  let s = seed >>> 0;
  const u = () => { s = (s * 1664525 + 1013904223) >>> 0; return (s + 0.5) / 2 ** 32; };
  return () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
}

/** Траектория с добавленным шумом амплитуды noise (значения обрезаются в [0, 1]) */
export function noisyIterate(r: number, x0: number, n: number, noise: number, seed: number): number[] {
  const g = gaussianRng(seed), out = [x0];
  let x = x0;
  for (let i = 0; i < n; i++) { x = Math.min(1, Math.max(0, logistic(r, x) + noise * g())); out.push(x); }
  return out;
}

export interface Lorenz { sigma: number; rho: number; beta: number }

/** Неподвижные точки Лоренца C± = (±√(β(ρ−1)), ±√(β(ρ−1)), ρ−1) и скорость сжатия объёма σ + 1 + β */
export function lorenzInfo(p: Lorenz): { cPlus: number[]; contraction: number } {
  const a = Math.sqrt(p.beta * (p.rho - 1));
  return { cPlus: [a, a, p.rho - 1], contraction: p.sigma + 1 + p.beta };
}
export const LORENZ_CLASSIC: Lorenz = { sigma: 10, rho: 28, beta: 8 / 3 };

function lorenzRhs(p: Lorenz, [x, y, z]: number[]): number[] {
  return [p.sigma * (y - x), x * (p.rho - z) - y, x * y - p.beta * z];
}

/** Интегрирование методом Рунге–Кутты 4-го порядка */
export function lorenzRK4(p: Lorenz, start: number[], dt: number, steps: number): number[][] {
  const out: number[][] = [start.slice()];
  let s = start.slice();
  for (let i = 0; i < steps; i++) {
    const k1 = lorenzRhs(p, s);
    const k2 = lorenzRhs(p, s.map((v, j) => v + (dt / 2) * k1[j]));
    const k3 = lorenzRhs(p, s.map((v, j) => v + (dt / 2) * k2[j]));
    const k4 = lorenzRhs(p, s.map((v, j) => v + dt * k3[j]));
    s = s.map((v, j) => v + (dt / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
    out.push(s);
  }
  return out;
}
