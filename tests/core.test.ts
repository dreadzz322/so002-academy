// Тесты логики: прогресс, XP, импорт/экспорт, числовые ответы, физические проверки
import { describe, it, expect, beforeEach } from 'vitest';
import {
  emptyProgress, recordAnswer, xpOf, levelOf, isUnlocked, save, load, validateImport, syncJson, mergeProgress, MAX_XP,
} from '../src/lib/progress';
import { MISSION_BY_ID, READY_IDS } from '../src/data/missions';
import { parseAnswer, checkNumeric } from '../src/lib/numeric';
import { oamSpectrum, pOf, multiscale, totalVariation, convergenceL1 } from '../src/lib/fft';
import { vortexField, windingNumber } from '../src/lib/optics';
import { iterate, lyapunov, lorenzRK4, LORENZ_CLASSIC } from '../src/lib/chaos';
import type { Progress, Question } from '../src/types';

function solveAll(p: Progress, id: string): Progress {
  MISSION_BY_ID[id].questions.forEach((_q: Question, i) => { p = recordAnswer(p, id, i, true, 0); });
  return p;
}

beforeEach(() => localStorage.clear());

describe('прогресс и XP', () => {
  it('1) полный цикл M001 и M002 + «перезагрузка» сохраняет прогресс', () => {
    let p = emptyProgress();
    p = solveAll(p, 'M001');
    expect(p.completedIds).toContain('M001');
    expect(isUnlocked(p, 'M002')).toBe(true);
    p = solveAll(p, 'M002');
    expect(xpOf(p)).toBe(50);
    save(p);
    const reloaded = load();
    expect(reloaded.completedIds).toEqual(['M001', 'M002']);
    expect(xpOf(reloaded)).toBe(50);
  });

  it('XP не начисляется, пока не решены все вопросы', () => {
    let p = recordAnswer(emptyProgress(), 'M001', 0, true, 0);
    p = recordAnswer(p, 'M001', 1, true, 2);
    expect(xpOf(p)).toBe(0);
    p = recordAnswer(p, 'M001', 2, false, 0);
    expect(xpOf(p)).toBe(0);
    p = recordAnswer(p, 'M001', 2, true, 1); // после ошибки и подсказки — засчитывается
    expect(xpOf(p)).toBe(25);
  });

  it('2) повтор миссии не удваивает XP', () => {
    let p = solveAll(emptyProgress(), 'M001');
    p = solveAll(p, 'M001');
    p = solveAll(p, 'M001');
    expect(xpOf(p)).toBe(25);
    expect(p.completedIds.filter((x) => x === 'M001')).toHaveLength(1);
  });

  it('ошибки не отнимают XP', () => {
    let p = solveAll(emptyProgress(), 'M001');
    p = recordAnswer(p, 'M001', 0, false, 0);
    expect(xpOf(p)).toBe(25);
  });

  it('4) закрытые миссии не начисляют XP', () => {
    let p = solveAll(emptyProgress(), 'M003'); // M002 ещё не освоена
    expect(xpOf(p)).toBe(0);
    expect(p.completedIds).not.toContain('M003');
    p = recordAnswer(p, 'M999', 0, true, 0); // несуществующая миссия
    expect(xpOf(p)).toBe(0);
    expect(READY_IDS.has('M999')).toBe(false);
  });

  it('уровни: 0–7, при 800 XP — «курс пройден» без 8-го уровня', () => {
    expect(levelOf(0)).toMatchObject({ level: 0, rank: 'Стажёр' });
    expect(levelOf(99).level).toBe(0);
    expect(levelOf(100)).toMatchObject({ level: 1, rank: 'Наблюдатель' });
    expect(levelOf(775).level).toBe(7);
    expect(levelOf(MAX_XP)).toMatchObject({ level: 7, done: true, rank: 'Научный исследователь' });
  });
});

describe('5) экспорт и импорт', () => {
  it('экспорт → импорт сохраняет прогресс', () => {
    const p = solveAll(solveAll(emptyProgress(), 'M001'), 'M002');
    const r = validateImport(syncJson(p));
    expect(r.ok).toBe(true);
    expect(r.progress?.completedIds).toEqual(['M001', 'M002']);
  });
  it('сломанный JSON отвергается', () => {
    expect(validateImport('{ это не json').ok).toBe(false);
    expect(validateImport('{"version":2,"completedIds":[]}').ok).toBe(false);
    expect(validateImport('{"version":1,"completedIds":"M001"}').ok).toBe(false);
  });
  it('неизвестные и неготовые id не засчитываются', () => {
    const r = validateImport(JSON.stringify({ version: 1, completedIds: ['M001', 'M999', 'X030', 'M001'], attempts: {}, notes: [], currentId: 'M001', updatedAt: '' }));
    expect(r.ok).toBe(true);
    expect(r.progress?.completedIds).toEqual(['M001']);
    expect(r.unknownIds).toEqual(['M999', 'X030']);
    expect(xpOf(r.progress!)).toBe(25);
  });
  it('объединение не дублирует миссии', () => {
    const a = solveAll(emptyProgress(), 'M001');
    const b = solveAll(solveAll(emptyProgress(), 'M001'), 'M002');
    expect(xpOf(mergeProgress(a, b))).toBe(50);
  });
  it('HTML в заметке хранится как текст', () => {
    const r = validateImport(JSON.stringify({ version: 1, completedIds: [], notes: [{ id: 'n1', text: '<img src=x onerror=alert(1)>', createdAt: '2026-11-30' }] }));
    expect(r.progress?.notes[0].text).toBe('<img src=x onerror=alert(1)>');
  });
});

describe('числовые ответы', () => {
  it('десятичная запятая, дроби, π, NaN и единицы', () => {
    expect(parseAnswer('0,5').value).toBe(0.5);
    expect(parseAnswer(' -3 ').value).toBe(-3);
    expect(parseAnswer('1/8').value).toBe(0.125);
    expect(parseAnswer('2π/3').value).toBeCloseTo((2 * Math.PI) / 3, 12);
    expect(parseAnswer('π').value).toBeCloseTo(Math.PI, 12);
    expect(parseAnswer('abc').ok).toBe(false);
    expect(parseAnswer('').ok).toBe(false);
    expect(parseAnswer('NaN').ok).toBe(false);
    expect(parseAnswer('1/0').ok).toBe(false);
    expect(parseAnswer('180°', '°').value).toBe(180);
    expect(parseAnswer('180°', 'рад').ok).toBe(false);
    expect(parseAnswer('5 кг').ok).toBe(false);
  });
  it('допуск', () => {
    expect(checkNumeric('2,094', (2 * Math.PI) / 3, 0.01).correct).toBe(true);
    expect(checkNumeric('2,2', (2 * Math.PI) / 3, 0.01).correct).toBe(false);
  });
});

describe('6) математика и физика', () => {
  it('180° = π и 360° = 2π', () => {
    const toRad = (d: number) => (d * Math.PI) / 180;
    expect(toRad(180)).toBeCloseTo(Math.PI, 14);
    expect(toRad(360)).toBeCloseTo(2 * Math.PI, 14);
  });
  it('ℓ = 0 без модуляции: P₀ = 1', () => {
    const s = oamSpectrum(0, [], 0, 1024);
    expect(pOf(s, 0)).toBeCloseTo(1, 12);
  });
  it('ℓ = 1 без модуляции: P₁ = 1; отрицательные индексы на месте', () => {
    expect(pOf(oamSpectrum(1, [], 0, 1024), 1)).toBeCloseTo(1, 12);
    expect(pOf(oamSpectrum(-2, [], 0, 1024), -2)).toBeCloseTo(1, 12);
  });
  it('ΣP ≈ 1, среднее = ℓ, дисперсия = (ε²/2)Σ(ab)²ⁿ, сетка сходится', () => {
    const h = multiscale(6, 0.65, 3, [0, 1, 2, 3, 4, 5]);
    const s = oamSpectrum(1, h, 0.5, 8192);
    expect(s.total).toBeCloseTo(1, 10);
    expect(s.mean).toBeCloseTo(1, 8);
    const theory = h.reduce((acc, x) => acc + (0.5 * x.amp * x.k) ** 2 / 2, 0);
    expect(s.variance).toBeCloseTo(theory, 6);
    expect(Math.sqrt(s.variance)).toBeCloseTo(11.60962, 4); // σ из E01
    expect(convergenceL1(1, h, 0.5, 4096)).toBeLessThan(1e-9);
  });
  it('одна гармоника по Якоби–Ангеру: P(ℓ) = J₀(C)², при C = 0,5 ≈ 0,8801', () => {
    const s = oamSpectrum(1, [{ k: 3, amp: 1, theta: 0 }], 0.5, 1024);
    expect(pOf(s, 1)).toBeCloseTo(0.938469807 ** 2, 8); // J₀(0,5) = 0,938469807…
  });
  it('фазовый след для 3ⁿ растёт как ε⁴ (вес резонанса W = 4)', () => {
    const th = [0.3, 2.1, 4.0, 1.2];
    const tv = (e: number) => totalVariation(oamSpectrum(1, multiscale(4, 0.65, 3, th), e, 2048), oamSpectrum(1, multiscale(4, 0.65, 3, [0, 0, 0, 0]), e, 2048));
    const slope = Math.log(tv(0.2) / tv(0.1)) / Math.log(2);
    expect(slope).toBeGreaterThan(3.7);
    expect(slope).toBeLessThan(4.3);
  });
  it('чистая фазовая модуляция не меняет входную интенсивность', () => {
    const mask = multiscale(3, 0.65, 3, [0, 1, 2]);
    const a = vortexField(1, 64, 2.5, mask, 0), b = vortexField(1, 64, 2.5, mask, 0.8);
    let maxDiff = 0;
    for (let i = 0; i < a.I.length; i++) maxDiff = Math.max(maxDiff, Math.abs(a.I[i] - b.I[i]));
    expect(maxDiff).toBe(0);
  });
  it('ℓ = 0: центр светлый; ℓ ≠ 0: центр тёмный; заряд по контуру = ℓ', () => {
    const c0 = vortexField(0, 64), c1 = vortexField(1, 64);
    const mid = 32 * 64 + 32;
    expect(c0.I[mid] / c0.maxI).toBeGreaterThan(0.9);
    expect(c1.I[mid] / c1.maxI).toBeLessThan(0.05);
    expect(windingNumber(3)).toBe(3);
    expect(windingNumber(-2, multiscale(3, 0.65, 3, [0, 0, 0]), 0.5)).toBe(-2);
  });
});

describe('7) хаос', () => {
  it('логистическое отображение при r = 2 сходится к 0,5 для типичных x₀', () => {
    for (const x0 of [0.1, 0.3, 0.7, 0.95]) expect(iterate(2, x0, 200)[200]).toBeCloseTo(0.5, 10);
  });
  it('при r = 2 точка 0,5 сверхустойчива: λ = −∞, а не случайное большое отрицательное число', () => {
    const l = lyapunov(2);
    expect(l.superstable).toBe(true);
    expect(l.lambda).toBe(-Infinity);
  });
  it('λ < 0 при r = 2,9 и λ > 0 при r = 4 (≈ ln 2)', () => {
    expect(lyapunov(2.9).lambda).toBeLessThan(0);
    expect(lyapunov(4, 0.2137).lambda).toBeCloseTo(Math.log(2), 1);
  });
  it('Лоренц RK4: шаг dt и dt/2 близки на коротком времени', () => {
    const a = lorenzRK4(LORENZ_CLASSIC, [1, 1, 1], 0.005, 400);
    const b = lorenzRK4(LORENZ_CLASSIC, [1, 1, 1], 0.0025, 800);
    const pa = a[400], pb = b[800];
    expect(Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2])).toBeLessThan(1e-4);
  });
});
