// Учебная модель оптического вихря во входной плоскости:
// U = A(r)·exp[i(ℓφ + δ(φ))], A = (r/w)^|ℓ|·exp[−(r/w)²].
import { phaseMask, type Harmonic } from './fft';

export interface Field { I: Float32Array; phase: Float32Array; size: number; extent: number; maxI: number }

/** Поле на сетке size×size в квадрате [−extent, extent]·w */
export function vortexField(ell: number, size: number, extent = 2.5, mask: Harmonic[] = [], eps = 0): Field {
  const I = new Float32Array(size * size), phase = new Float32Array(size * size);
  let maxI = 0;
  for (let j = 0; j < size; j++) {
    const y = extent - (2 * extent * (j + 0.5)) / size; // ось y вверх
    for (let i = 0; i < size; i++) {
      const x = -extent + (2 * extent * (i + 0.5)) / size;
      const r = Math.hypot(x, y);
      const phi = Math.atan2(y, x);
      const A = r ** Math.abs(ell) * Math.exp(-r * r);
      const amp = ell === 0 ? Math.exp(-r * r) : A;
      const intensity = amp * amp; // чистая фазовая маска не меняет |U|²
      I[j * size + i] = intensity;
      maxI = Math.max(maxI, intensity);
      const p = ell * phi + (eps ? phaseMask(phi, mask, eps) : 0);
      phase[j * size + i] = ((p % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    }
  }
  return { I, phase, size, extent, maxI };
}

/** Набег фазы по замкнутому контуру вокруг центра, делённый на 2π (топологический заряд) */
export function windingNumber(ell: number, mask: Harmonic[] = [], eps = 0, steps = 720): number {
  let total = 0;
  let prev = ell * 0 + phaseMask(0, mask, eps);
  for (let s = 1; s <= steps; s++) {
    const phi = (2 * Math.PI * s) / steps;
    const cur = ell * phi + phaseMask(phi, mask, eps);
    let d = cur - prev;
    // приводим скачок к (−π, π] — как при развёртке фазы из измеренных значений по модулю 2π
    d = Math.atan2(Math.sin(d), Math.cos(d));
    total += d;
    prev = cur;
  }
  return Math.round(total / (2 * Math.PI));
}

// Циклическая шкала фазы (HSL по кругу): 0 и 2π — один цвет
export function phaseColor(p: number): [number, number, number] {
  const h = p / (2 * Math.PI);
  return hslToRgb(h, 0.65, 0.5);
}

// «Инферно»-подобная шкала интенсивности (тёмный → оранжевый → светлый)
export function intensityColor(t: number): [number, number, number] {
  const stops: [number, number, number, number][] = [
    [0, 0, 0, 4], [0.25, 87, 16, 110], [0.5, 188, 55, 84], [0.75, 249, 142, 9], [1, 252, 255, 164],
  ];
  t = Math.max(0, Math.min(1, t));
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [t0, r0, g0, b0] = stops[i - 1], [t1, r1, g1, b1] = stops[i];
      const u = (t - t0) / (t1 - t0);
      return [r0 + u * (r1 - r0), g0 + u * (g1 - g0), b0 + u * (b1 - b0)];
    }
  }
  return [252, 255, 164];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const f = (n: number) => {
    const k = (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return [f(0), f(8), f(4)];
}
