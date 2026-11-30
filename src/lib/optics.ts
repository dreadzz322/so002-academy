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

/** Радиус самого яркого кольца для A = (r/w)^|ℓ|·exp[−(r/w)²]: максимум A² при r = w·√(|ℓ|/2) */
export const ringRadius = (ell: number) => Math.sqrt(Math.abs(ell) / 2);

export interface ContourData { wrapped: number[]; unwrapped: number[]; charge: number; t: number[] }

/**
 * Фаза поля вдоль окружности радиуса R с центром (cx, cy) (в единицах w).
 * Вихрь находится в начале координат; фаза в точке = ℓ·φ + δ(φ), φ — угол точки относительно вихря.
 * wrapped — то, что «видит» прибор (по модулю 2π, в [0, 2π)); unwrapped — после добавления ±2π на скачках.
 */
export function contourPhase(ell: number, cx: number, cy: number, R: number, mask: Harmonic[] = [], eps = 0, n = 240): ContourData {
  const wrapped: number[] = [], unwrapped: number[] = [], t: number[] = [];
  let prevRaw = 0, acc = 0;
  for (let s = 0; s <= n; s++) {
    const tt = (2 * Math.PI * s) / n;
    // обход начинаем с угла 0,6π, чтобы скачок свёрнутой фазы был виден в середине графика
    const a = 0.6 * Math.PI + tt;
    const x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
    const phi = Math.atan2(y, x);
    const p = ell * phi + phaseMask(phi, mask, eps);
    const w = ((p % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    if (s === 0) acc = w;
    else {
      let d = w - prevRaw;
      d = Math.atan2(Math.sin(d), Math.cos(d)); // скачок приводим к (−π, π]
      acc += d;
    }
    prevRaw = w;
    wrapped.push(w); unwrapped.push(acc); t.push(tt);
  }
  // «+ 0» превращает −0 в 0
  return { wrapped, unwrapped, t, charge: Math.round((unwrapped[n] - unwrapped[0]) / (2 * Math.PI)) + 0 };
}

/** Среднее и стандартное отклонение дискретного спектра {m: P_m} (P нормируются на сумму) */
export function spectrumMoments(P: Record<number, number>): { total: number; mean: number; sigma: number } {
  const total = Object.values(P).reduce((a, b) => a + b, 0);
  if (total <= 0) return { total: 0, mean: NaN, sigma: NaN };
  let mean = 0;
  for (const [m, p] of Object.entries(P)) mean += Number(m) * p / total;
  let v = 0;
  for (const [m, p] of Object.entries(P)) v += (Number(m) - mean) ** 2 * p / total;
  return { total, mean, sigma: Math.sqrt(v) };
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
