// Реестр симуляторов лаборатории
import type { ReactNode } from 'react';
import { AngleSim, CoordinatesSim, PowersSim, GraphSim, SinCosSim, WaveSim, SlopeSim, RmsSim, ComplexSim, InterferenceSim, PhaseMaskSim } from './basic';
import { VortexSim, OamSim, FractalSim, LensSim, ContourSim, OamBarsSim } from './optics';
import { LogisticSim, LorenzSim, CobwebSim, DivergenceSim } from './chaos';
import { HarmonicsSim, FourierSim, CompareSim } from './spectral';
import { BoxCountSim, MaskZoomSim, ResonanceSim } from './fractal';
import { CountingSim, InverseSim, LoopDesignSim, ProposalSim } from './research';

export interface SimInfo { id: string; title: string; mission: string; about: string; render: (initial?: unknown) => ReactNode }

/* eslint-disable @typescript-eslint/no-explicit-any */
export const SIMS: SimInfo[] = [
  { id: 'angle', title: 'Угол и обороты', mission: 'M001', about: 'Градусы, радианы, накопленный угол и положение стрелки', render: (i) => <AngleSim initial={i as number} /> },
  { id: 'coordinates', title: 'Координаты', mission: 'M002', about: 'x, y, r и угол φ; в центре угол не определён', render: (i) => <CoordinatesSim initial={i as number[]} /> },
  { id: 'powers', title: 'Степени и масштаб', mission: 'M003', about: 'Растущий ряд bⁿ и убывающий aⁿ', render: (i) => <PowersSim initial={i as any} /> },
  { id: 'graph', title: 'График y = x²', mission: 'M004', about: 'Считывание координат с графика', render: (i) => <GraphSim initial={i as any} /> },
  { id: 'sincos', title: 'Синус и косинус', mission: 'M005', about: 'Вращающаяся стрелка и её проекции', render: () => <SinCosSim /> },
  { id: 'wave', title: 'Амплитуда, частота, фаза', mission: 'M006', about: 'A cos(kx + θ)', render: () => <WaveSim /> },
  { id: 'slope', title: 'Секущая и касательная', mission: 'M007', about: 'Производная как предел наклона', render: () => <SlopeSim /> },
  { id: 'rms', title: 'Сумма, площадь, RMS', mission: 'M008', about: 'Прямоугольники и среднеквадратичное', render: () => <RmsSim /> },
  { id: 'complex', title: 'Комплексная плоскость', mission: 'M009', about: 'z = x + iy, сложение, умножение на i, модуль, аргумент, exp(iφ)', render: () => <ComplexSim /> },
  { id: 'interference', title: 'Интерференция', mission: 'M011', about: 'Сложение двух полей, I(Δ), полосы', render: () => <InterferenceSim /> },
  { id: 'phasemask', title: 'Фаза под маской', mission: 'M012', about: 'Чистая фазовая модуляция и опорная волна', render: () => <PhaseMaskSim /> },
  { id: 'vortex', title: 'Виртуальный вихрь', mission: 'M013', about: 'Карты интенсивности и фазы, ℓ от −5 до 5', render: () => <VortexSim /> },
  { id: 'contour', title: 'Обход вокруг вихря', mission: 'M014', about: 'Свёрнутая и развёрнутая фаза, топологический заряд', render: () => <ContourSim /> },
  { id: 'oambars', title: 'Конструктор спектра ОУМ', mission: 'M015', about: 'Доли P_m, среднее и σ', render: () => <OamBarsSim /> },
  { id: 'lens', title: 'Цилиндрическая линза (эталоны E03)', mission: 'M016', about: 'Статические расчётные панели', render: () => <LensSim /> },
  { id: 'harmonics', title: 'Собери сигнал из гармоник', mission: 'M017', about: 'Амплитуды гармоник, ортогональность, «взлом» сигнала', render: () => <HarmonicsSim /> },
  { id: 'fourier', title: 'Фурье руками', mission: 'M018', about: 'Коэффициенты c_m, число точек N, алиасинг', render: () => <FourierSim /> },
  { id: 'compare', title: 'Допрос спектра: TV и энтропия', mission: 'M020', about: 'Два распределения, TV, S в битах', render: () => <CompareSim /> },
  { id: 'oam', title: 'Спектр ОУМ (FFT)', mission: 'M019', about: 'P_m, ΣP, среднее, σ, S, TV, сходимость', render: () => <OamSim /> },
  { id: 'fractal', title: 'Фракталы и маска', mission: 'M021', about: 'Кантор, Серпинский, D, маска δ(φ)', render: () => <FractalSim /> },
  { id: 'boxcount', title: 'Подсчёт клеток', mission: 'M022', about: 'Размерность Серпинского по клеткам и конечные масштабы', render: () => <BoxCountSim /> },
  { id: 'maskzoom', title: 'Лупа для маски', mission: 'M023', about: 'Конечная сумма гармоник под увеличением', render: () => <MaskZoomSim /> },
  { id: 'resonance', title: 'Детектор резонансов', mission: 'M024', about: 'Вес W и измеренный наклон TV по ε', render: () => <ResonanceSim /> },
  { id: 'logistic', title: 'Логистическое отображение', mission: 'M025', about: 'Бифуркации, две траектории, λ', render: () => <LogisticSim /> },
  { id: 'cobweb', title: 'Паутинная диаграмма', mission: 'M025', about: 'Итерации, неподвижные точки, устойчивость', render: () => <CobwebSim /> },
  { id: 'divergence', title: 'Хаос или шум', mission: 'M027', about: 'Разбегание траекторий, λ, режим шума', render: () => <DivergenceSim /> },
  { id: 'lorenz', title: 'Система Лоренца', mission: 'M028', about: 'RK4, проекция 3D, проверка шага', render: () => <LorenzSim /> },
  { id: 'counting', title: 'Счётчик фотонов', mission: 'M029', about: 'Разброс оценок, интервалы Уилсона и Клоппера–Пирсона', render: () => <CountingSim /> },
  { id: 'inverse', title: 'Обратная задача', mission: 'M030', about: 'Мода-свидетель, зеркальная ветвь, второе измерение', render: () => <InverseSim /> },
  { id: 'loopdesign', title: 'Конструктор петли E05', mission: 'M031', about: 'Чек-лист оптической обратной связи', render: () => <LoopDesignSim /> },
  { id: 'proposal', title: 'Исследовательское предложение', mission: 'M032', about: 'Одна страница с проверкой формулировок', render: () => <ProposalSim /> },
];
export const SIM_BY_ID = Object.fromEntries(SIMS.map((s) => [s.id, s]));
