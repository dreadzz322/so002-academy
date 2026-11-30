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

export interface Lorenz { sigma: number; rho: number; beta: number }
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
