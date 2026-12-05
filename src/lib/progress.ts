// Прогресс ученика: схема JSON v1, XP, ранги, навыки, хранение, импорт/экспорт.
import { CURRICULUM, prerequisitesOf } from '../data/curriculum';
import { MISSION_BY_ID, READY_IDS } from '../data/missions';
import { FINALS, FINAL_BY_ID } from '../data/finals';
import type { Progress, Skill, Note } from '../types';

export const XP_PER_MISSION = 25;
export const RANKS = [
  'Стажёр', 'Наблюдатель', 'Волновой аналитик', 'Дешифровщик',
  'Спектральный агент', 'Архитектор фракталов', 'Исследователь хаоса', 'Научный исследователь',
];
export const MAX_XP = CURRICULUM.length * XP_PER_MISSION; // 800
const KEY = 'so002-academy-progress-v1';
const KNOWN = new Set(CURRICULUM.map((c) => c.id));

export function emptyProgress(): Progress {
  return { version: 1, completedIds: [], attempts: {}, notes: [], currentId: 'M001', updatedAt: new Date().toISOString() };
}

/** засчитываются только уникальные id реально готовых миссий */
export function validCompleted(p: Progress): string[] {
  return [...new Set(p.completedIds)].filter((id) => KNOWN.has(id) && READY_IDS.has(id));
}

export function xpOf(p: Progress): number {
  return validCompleted(p).length * XP_PER_MISSION;
}

export function levelOf(xp: number): { level: number; rank: string; done: boolean; toNext: number } {
  const level = Math.min(RANKS.length - 1, Math.floor(xp / 100));
  const done = xp >= MAX_XP;
  const toNext = done ? 0 : level === RANKS.length - 1 ? MAX_XP - xp : (level + 1) * 100 - xp;
  return { level, rank: RANKS[level], done, toNext };
}

export function skillProgress(p: Progress, skill: Skill): { done: number; total: number } {
  const tagged = CURRICULUM.filter((c) => c.skills.includes(skill));
  const done = validCompleted(p).filter((id) => tagged.some((c) => c.id === id)).length;
  return { done, total: tagged.length };
}

export function isReady(id: string): boolean {
  return READY_IDS.has(id);
}

export function isUnlocked(p: Progress, id: string): boolean {
  if (!isReady(id)) return false;
  const done = new Set(validCompleted(p));
  return prerequisitesOf(id).every((x) => done.has(x));
}

export function isCompleted(p: Progress, id: string): boolean {
  return validCompleted(p).includes(id);
}

/** Записать ответ. Миссия осваивается, когда решены все обязательные вопросы (с подсказками — тоже). */
export function recordAnswer(p: Progress, missionId: string, qIndex: number, correct: boolean, hintsUsed: number): Progress {
  const mission = MISSION_BY_ID[missionId];
  if (!mission || !isUnlocked(p, missionId)) return p; // закрытые миссии не начисляют прогресс
  const prevM = p.attempts[missionId] ?? {};
  const prevQ = prevM[String(qIndex)] ?? { tries: 0, solved: false, hintsUsed: 0 };
  const q = { tries: prevQ.tries + 1, solved: prevQ.solved || correct, hintsUsed: Math.max(prevQ.hintsUsed, hintsUsed) };
  const attempts = { ...p.attempts, [missionId]: { ...prevM, [String(qIndex)]: q } };
  const allSolved = mission.questions.every((_, i) => attempts[missionId][String(i)]?.solved);
  const completedIds = allSolved && !p.completedIds.includes(missionId) ? [...p.completedIds, missionId] : p.completedIds;
  return { ...p, attempts, completedIds, currentId: missionId, updatedAt: new Date().toISOString() };
}

// ---------- Итоговые дела глав (без XP, дают печать «Глава закрыта») ----------
export function finalUnlocked(p: Progress, fid: string): boolean {
  const f = FINAL_BY_ID[fid];
  if (!f) return false;
  const done = new Set(validCompleted(p));
  return CURRICULUM.filter((c) => c.chapter === f.chapter).every((c) => done.has(c.id));
}

export function finalSolved(p: Progress, fid: string): boolean {
  const f = FINAL_BY_ID[fid];
  return !!f && f.questions.every((_, i) => p.attempts[fid]?.[String(i)]?.solved);
}

export function recordFinal(p: Progress, fid: string, qIndex: number, correct: boolean, hintsUsed: number): Progress {
  if (!FINAL_BY_ID[fid] || !finalUnlocked(p, fid)) return p;
  const prevM = p.attempts[fid] ?? {};
  const prevQ = prevM[String(qIndex)] ?? { tries: 0, solved: false, hintsUsed: 0 };
  const q = { tries: prevQ.tries + 1, solved: prevQ.solved || correct, hintsUsed: Math.max(prevQ.hintsUsed, hintsUsed) };
  return { ...p, attempts: { ...p.attempts, [fid]: { ...prevM, [String(qIndex)]: q } }, updatedAt: new Date().toISOString() };
}

export const closedChapters = (p: Progress) => FINALS.filter((f) => finalSolved(p, f.id)).map((f) => f.chapter);

export function addNote(p: Progress, text: string, missionId?: string): Progress {
  const note: Note = { id: `N${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, text: text.slice(0, 5000), missionId, createdAt: new Date().toISOString() };
  return { ...p, notes: [...p.notes, note], updatedAt: note.createdAt };
}

export function nextMission(p: Progress): string | null {
  for (const c of CURRICULUM) {
    if (isUnlocked(p, c.id) && !isCompleted(p, c.id)) return c.id;
  }
  return null;
}

// ---------- Хранение (localStorage с запасным вариантом в памяти) ----------
let memory: string | null = null;
export type StorageStatus = 'ok' | 'memory';
let status: StorageStatus = 'ok';
export const storageStatus = () => status;

export function load(): Progress {
  let raw: string | null = null;
  try { raw = window.localStorage.getItem(KEY); } catch { status = 'memory'; raw = memory; }
  if (!raw) return emptyProgress();
  const v = validateImport(raw);
  return v.ok && v.progress ? v.progress : emptyProgress();
}

export function save(p: Progress): void {
  const raw = JSON.stringify(p);
  try { window.localStorage.setItem(KEY, raw); status = 'ok'; } catch { status = 'memory'; memory = raw; }
}

export function resetStorage(): void {
  memory = null;
  try { window.localStorage.removeItem(KEY); } catch { /* хранилище недоступно */ }
}

// ---------- Импорт ----------
export interface ImportResult {
  ok: boolean;
  error?: string;
  progress?: Progress;
  unknownIds: string[];
}

export function validateImport(text: string): ImportResult {
  let data: unknown;
  try { data = JSON.parse(text); } catch { return { ok: false, error: 'Файл не является корректным JSON.', unknownIds: [] }; }
  // поддерживаем и «чистый» прогресс, и файл синхронизации { progress: {...} }
  const d = (data && typeof data === 'object' && 'progress' in (data as object) ? (data as { progress: unknown }).progress : data) as Record<string, unknown>;
  if (!d || typeof d !== 'object') return { ok: false, error: 'Нет объекта прогресса.', unknownIds: [] };
  if (d.version !== 1) return { ok: false, error: 'Неподдерживаемая версия схемы (нужна version: 1).', unknownIds: [] };
  if (!Array.isArray(d.completedIds) || !d.completedIds.every((x) => typeof x === 'string'))
    return { ok: false, error: 'Поле completedIds должно быть списком строк.', unknownIds: [] };
  const ids = d.completedIds as string[];
  const unknownIds = ids.filter((id) => !KNOWN.has(id) || !READY_IDS.has(id));
  const attempts: Progress['attempts'] = {};
  if (d.attempts && typeof d.attempts === 'object') {
    for (const [mid, qs] of Object.entries(d.attempts as Record<string, unknown>)) {
      if ((!KNOWN.has(mid) && !FINAL_BY_ID[mid]) || !qs || typeof qs !== 'object') continue; // миссии и итоговые дела
      attempts[mid] = {};
      for (const [qi, a] of Object.entries(qs as Record<string, unknown>)) {
        const at = a as Record<string, unknown>;
        if (at && typeof at.tries === 'number' && typeof at.solved === 'boolean')
          attempts[mid][qi] = { tries: Math.max(0, Math.floor(at.tries)), solved: at.solved, hintsUsed: typeof at.hintsUsed === 'number' ? at.hintsUsed : 0 };
      }
    }
  }
  const notes: Note[] = Array.isArray(d.notes)
    ? (d.notes as unknown[]).filter((n): n is Note => !!n && typeof (n as Note).text === 'string' && typeof (n as Note).id === 'string')
        .map((n) => ({ id: n.id, text: String(n.text).slice(0, 5000), missionId: typeof n.missionId === 'string' ? n.missionId : undefined, createdAt: typeof n.createdAt === 'string' ? n.createdAt : new Date().toISOString() }))
    : [];
  const progress: Progress = {
    version: 1,
    completedIds: [...new Set(ids.filter((id) => KNOWN.has(id) && READY_IDS.has(id)))],
    attempts,
    notes,
    currentId: typeof d.currentId === 'string' && KNOWN.has(d.currentId) ? d.currentId : 'M001',
    updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : new Date().toISOString(),
  };
  return { ok: true, progress, unknownIds };
}

export function mergeProgress(a: Progress, b: Progress): Progress {
  const attempts: Progress['attempts'] = { ...a.attempts };
  for (const [mid, qs] of Object.entries(b.attempts)) {
    attempts[mid] = { ...(attempts[mid] ?? {}) };
    for (const [qi, at] of Object.entries(qs)) {
      const old = attempts[mid][qi];
      attempts[mid][qi] = old ? { tries: Math.max(old.tries, at.tries), solved: old.solved || at.solved, hintsUsed: Math.max(old.hintsUsed, at.hintsUsed) } : at;
    }
  }
  const noteIds = new Set(a.notes.map((n) => n.id));
  return {
    version: 1,
    completedIds: [...new Set([...a.completedIds, ...b.completedIds])],
    attempts,
    notes: [...a.notes, ...b.notes.filter((n) => !noteIds.has(n.id))],
    currentId: a.currentId,
    updatedAt: new Date().toISOString(),
  };
}

// ---------- Синхронизация: Markdown + JSON ----------
export function syncMarkdown(p: Progress): string {
  const xp = xpOf(p);
  const lv = levelOf(xp);
  const lines = [
    '# SO-002 Secret Lab Academy — синхронизация учебного прогресса',
    `Дата: ${new Date().toISOString().slice(0, 10)} · схема прогресса v1`,
    '',
    'Это учебный прогресс, а не научный журнал исследования. Очки опыта не означают научную достоверность.',
    '',
    `- XP: ${xp} из ${MAX_XP}`,
    `- Ранг: ${lv.level} — ${lv.rank}${lv.done ? ' (курс пройден)' : ''}`,
    `- Освоено миссий: ${validCompleted(p).length} из ${CURRICULUM.length} (готовых уроков на сайте: ${READY_IDS.size})`,
    `- Закрыто глав (итоговые дела): ${closedChapters(p).length} из ${FINALS.length}${closedChapters(p).length ? ` — ${closedChapters(p).join(', ')}` : ''}`,
    '',
    '## Освоенные миссии',
    ...validCompleted(p).map((id) => `- ${id} ${MISSION_BY_ID[id]?.title ?? ''}`),
    '',
    '## Мои заметки',
    ...(p.notes.length ? p.notes.map((n) => `- ${n.createdAt.slice(0, 10)}${n.missionId ? ` [${n.missionId}]` : ''}: ${n.text.replace(/\n/g, ' ')}`) : ['- (нет)']),
    '',
    '## Где я застрял (миссии с несколькими попытками)',
    ...Object.entries(p.attempts).flatMap(([mid, qs]) =>
      Object.entries(qs).filter(([, a]) => a.tries > 1).map(([qi, a]) => `- ${mid}, вопрос ${Number(qi) + 1}: попыток ${a.tries}, подсказок ${a.hintsUsed}${a.solved ? ', решено' : ''}`)),
    '',
  ];
  return lines.join('\n');
}

export function syncJson(p: Progress): string {
  return JSON.stringify({ kind: 'so002-academy-progress', exportedAt: new Date().toISOString(), progress: p }, null, 2);
}
