// Комплексные числа и интерференция двух полей (глава III)

export interface C { re: number; im: number }

export const c = (re: number, im = 0): C => ({ re, im });
export const add = (a: C, b: C): C => ({ re: a.re + b.re, im: a.im + b.im });
export const mul = (a: C, b: C): C => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
export const abs2 = (a: C): number => a.re * a.re + a.im * a.im;
export const abs = (a: C): number => Math.sqrt(abs2(a));
/** аргумент в (−π, π]; для нуля не определён (NaN) */
export const arg = (a: C): number => (a.re === 0 && a.im === 0 ? NaN : Math.atan2(a.im, a.re));
/** A·exp(iφ) = A cos φ + i A sin φ (формула Эйлера) */
export const polar = (A: number, phi: number): C => ({ re: A * Math.cos(phi), im: A * Math.sin(phi) });

/** Интенсивность суммы двух полей прямым сложением комплексных чисел */
export function intensityOfSum(A1: number, A2: number, delta: number): number {
  return abs2(add(polar(A1, 0), polar(A2, delta)));
}

/** Та же интенсивность по формуле интерференции: I = A1² + A2² + 2·A1·A2·cos Δ */
export function interferenceFormula(A1: number, A2: number, delta: number): number {
  return A1 * A1 + A2 * A2 + 2 * A1 * A2 * Math.cos(delta);
}
