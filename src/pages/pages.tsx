// Главная, карта, лаборатория, доска, справочник, журнал, прогресс/синхронизация
import { useRef, useState } from 'react';
import { CURRICULUM, CHAPTERS, ROMAN } from '../data/curriculum';
import { MISSION_BY_ID, READY_IDS } from '../data/missions';
import { EVIDENCE, LITERATURE, FIGURES, STATUS_MARK, type Evidence, type Status } from '../data/evidence';
import { GLOSSARY, FORMULAS } from '../data/glossary';
import { FINALS } from '../data/finals';
import { SKILLS, type Progress } from '../types';
import { useProgress, href } from '../state';
import { Sheet, Tex, FieldNote } from '../components/ui';
import { SIMS, SIM_BY_ID } from '../components/sims';
import {
  xpOf, levelOf, skillProgress, isUnlocked, isCompleted, isReady, nextMission, MAX_XP, RANKS,
  validateImport, mergeProgress, emptyProgress, resetStorage, syncMarkdown, syncJson, storageStatus, addNote,
  finalSolved, finalUnlocked, closedChapters,
} from '../lib/progress';

function Stamps({ p }: { p: Progress }) {
  const closed = closedChapters(p);
  return (
    <div style={{ marginTop: 10 }}>
      <p className="mono" style={{ fontSize: 13, margin: '0 0 6px' }}>Печати глав: {closed.length} из {FINALS.length}</p>
      <div className="row" style={{ gap: 6 }}>
        {FINALS.map((f) => closed.includes(f.chapter)
          ? <a key={f.id} href={href('final', f.id)} className="badge done" title={f.title}>{ROMAN[f.chapter - 1]} ✓</a>
          : <a key={f.id} href={href('final', f.id)} className="badge lock" title={f.title}>{ROMAN[f.chapter - 1]}</a>)}
      </div>
    </div>
  );
}

const asset = (p: string) => import.meta.env.BASE_URL + p;

/* ---------- Главная «Дело SO-002» ---------- */
export function HomePage() {
  const { progress } = useProgress();
  const xp = xpOf(progress), lv = levelOf(xp);
  const next = nextMission(progress);
  const nextM = next ? MISSION_BY_ID[next] : null;
  return (
    <>
      <Sheet code="SO-001 + SO-002 / главное дело">
        <p className="kicker">Главное дело · SO-002</p>
        <h1>Свет скрывает свою структуру</h1>
        <p className="lead">Можно ли восстановить скрытую многомасштабную фазу света по его наблюдаемому отпечатку? Чтобы читать формулы этого расследования самостоятельно, начнём математику с нуля — с угла и числа π.</p>
        <div className="grid2" style={{ marginTop: 16 }}>
          <figure><img src={asset('figures/results/intensity.png')} alt="Интенсивность пучка во входной плоскости" loading="lazy" /><figcaption>Улика: интенсивность · численная модель E01</figcaption></figure>
          <figure><img src={asset('figures/results/phase_multiscale.png')} alt="Скрытая фаза с многомасштабной маской" loading="lazy" /><figcaption>Улика: скрытая фаза · численная модель E01</figcaption></figure>
        </div>
        <p><span className="stamp">Расследование открыто</span></p>
        <p className="muted" style={{ fontSize: 14 }}>Численные эксперименты E01–E03 и E02c выполнены. Лабораторных измерений нет. Научная новизна не установлена. «Секретно» — игровое оформление.</p>
      </Sheet>
      <div className="grid2">
        <Sheet code="текущая миссия">
          {nextM ? <>
            <p className="kicker">{nextM.id}</p>
            <h2>{nextM.title}</h2>
            <p>{nextM.hook}</p>
            <a className="btn primary" href={href('mission', nextM.id)}>{progress.completedIds.length ? 'Продолжить' : 'Начать расследование'}</a>
          </> : <>
            {READY_IDS.size === CURRICULUM.length ? <>
              <h2>Курс пройден</h2>
              <p>Все {CURRICULUM.length} миссий освоены. Дальше — настоящая работа: план E04a/E04b на доске расследования и черновик предложения в лаборатории.</p>
              <a className="btn" href={href('board')}>К доске расследования</a>
            </> : <>
              <h2>Все готовые миссии освоены</h2>
              <p>Готово уроков на сайте: {READY_IDS.size} из {CURRICULUM.length}. Следующие главы в разработке — загляни в лабораторию и архив.</p>
              <a className="btn" href={href('lab')}>В лабораторию</a>
            </>}
          </>}
        </Sheet>
        <Sheet code="личное дело">
          <p className="kicker">Ранг {lv.level}</p>
          <h2>{lv.rank}</h2>
          <p className="mono">{xp} / {MAX_XP} XP {lv.done ? '· курс пройден' : `· до следующего ранга ${lv.toNext} XP`}</p>
          <SkillBars p={progress} />
          <Stamps p={progress} />
          <p className="muted" style={{ fontSize: 13 }}>Ранг отражает учебный прогресс на этом сайте, а не профессиональную квалификацию и не научную достоверность результатов.</p>
        </Sheet>
      </div>
    </>
  );
}

export function SkillBars({ p }: { p: Progress }) {
  return (
    <div className="skillbars">
      {SKILLS.map((s) => {
        const { done, total } = skillProgress(p, s);
        return (
          <div key={s} className="skillbar">
            <span>{s}</span>
            <div className="bar" role="progressbar" aria-label={`Навык ${s}`} aria-valuenow={done} aria-valuemin={0} aria-valuemax={total}><i style={{ width: `${(100 * done) / total}%` }} /></div>
            <span className="mono">{done}/{total}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Карта навыков ---------- */
export function MapPage() {
  const { progress } = useProgress();
  return (
    <>
      <Sheet code="оперативная карта">
        <h1>Карта расследования</h1>
        <p className="lead">8 глав, 32 миссии по 25 XP. Миссия открывается, когда освоена предыдущая. Готовых уроков сейчас: {READY_IDS.size}. Остальные помечены «в разработке» и не начисляют очков.</p>
        <p className="muted">Обозначения: ✓ ОСВОЕНО · ▶ ОТКРЫТО · ⊘ ЗАКРЫТО · ✎ В РАЗРАБОТКЕ (статус дублируется текстом, а не только цветом).</p>
      </Sheet>
      {CHAPTERS.map((title, ci) => (
        <section key={title} className="chapter">
          <h2><span className="num">ГЛАВА {ROMAN[ci]}</span>{title}</h2>
          <div className="missions">
            {CURRICULUM.filter((c) => c.chapter === ci + 1).map((c) => {
              const ready = isReady(c.id), done = isCompleted(progress, c.id), open = isUnlocked(progress, c.id);
              const badge = done ? ['done', '✓ ОСВОЕНО'] : !ready ? ['dev', '✎ В РАЗРАБОТКЕ'] : open ? ['open', '▶ ОТКРЫТО'] : ['lock', '⊘ ЗАКРЫТО'];
              return (
                <a key={c.id} href={href('mission', c.id)} className={'mcard' + (done ? ' done' : '') + (!open && !done ? ' locked' : '')}>
                  <span className="id"><span>{c.id}</span><span className={'badge ' + badge[0]}>{badge[1]}</span></span>
                  <h3>{c.title}</h3>
                  <p>{c.outcome}</p>
                  <span className="tags">{c.skills.map((s) => <span key={s} className="tag">{s}</span>)}</span>
                </a>
              );
            })}
            {(() => {
              const f = FINALS[ci];
              const solved = finalSolved(progress, f.id), open = finalUnlocked(progress, f.id);
              const badge = solved ? ['done', '✓ ГЛАВА ЗАКРЫТА'] : open ? ['open', '▶ ОТКРЫТО'] : ['lock', '⊘ ПОСЛЕ 4 МИССИЙ'];
              return (
                <a href={href('final', f.id)} className={'mcard' + (solved ? ' done' : '') + (!open && !solved ? ' locked' : '')} style={{ borderStyle: 'dashed' }}>
                  <span className="id"><span>ИТОГОВОЕ ДЕЛО</span><span className={'badge ' + badge[0]}>{badge[1]}</span></span>
                  <h3>{f.title}</h3>
                  <p>Задача на всю главу. Без XP — даёт печать «Глава закрыта».</p>
                </a>
              );
            })()}
          </div>
        </section>
      ))}
    </>
  );
}

/* ---------- Лаборатория ---------- */
export function LabPage({ simId }: { simId?: string }) {
  const { progress } = useProgress();
  // «режим преподавателя» запоминается в браузере только для удобства; на XP не влияет
  const [all, setAllState] = useState(() => { try { return localStorage.getItem('so002-lab-all') === '1'; } catch { return false; } });
  const setAll = (v: boolean) => { setAllState(v); try { localStorage.setItem('so002-lab-all', v ? '1' : '0'); } catch { /* хранилище недоступно */ } };
  const allReadyDone = [...READY_IDS].every((id) => isCompleted(progress, id));
  const available = (missionId: string) => all || isUnlocked(progress, missionId) || isCompleted(progress, missionId) || (!isReady(missionId) && allReadyDone);
  if (simId && SIM_BY_ID[simId]) {
    const s = SIM_BY_ID[simId];
    return (
      <Sheet code={`лаборатория / ${s.id}`}>
        <a href={href('lab')} className="no-print">← все модели</a>
        <h1>{s.title}</h1>
        <p className="muted">{s.about}. Свободный режим: очки не начисляются. Связанная миссия: {s.mission}.</p>
        {available(s.mission) ? s.render() : <p className="notice">Модель откроется вместе с миссией {s.mission}. Можно включить «показать всю лабораторию» на <a href={href('lab')}>странице лаборатории</a>.</p>}
      </Sheet>
    );
  }
  return (
    <Sheet code="виртуальная лаборатория">
      <h1>Виртуальная лаборатория</h1>
      <p className="lead">Модели открываются по ходу курса: от угла и графика до вихря, спектра, фракталов и динамики. Свободный режим не начисляет XP.</p>
      <label className="row no-print"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> показать всю лабораторию досрочно (режим преподавателя, без XP)</label>
      <div className="missions" style={{ marginTop: 14 }}>
        {SIMS.map((s) => {
          const ok = available(s.mission);
          return ok ? (
            <a key={s.id} className="mcard" href={href('lab', s.id)}><span className="id"><span>{s.mission}</span><span className="badge open">▶ ОТКРЫТО</span></span><h3>{s.title}</h3><p>{s.about}</p></a>
          ) : (
            <div key={s.id} className="mcard locked" aria-disabled="true"><span className="id"><span>{s.mission}</span><span className="badge lock">⊘ ЗАКРЫТО</span></span><h3>{s.title}</h3><p>Откроется с миссией {s.mission}</p></div>
          );
        })}
      </div>
      <p className="sim-note">Научные ограничения: все модели учебные или численные. Ни одна из них не является лабораторным измерением.</p>
    </Sheet>
  );
}

/* ---------- Доска расследования ---------- */
const statusClass = (s: Status) => s === 'численно подтверждено' ? 's-num' : s === 'теория' ? 's-theory' : s.startsWith('передано') ? 's-claude' : s === 'гипотеза' || s === 'ограничение' || s === 'лабораторная проверка отсутствует' ? 's-hyp' : 's-plan';

export function BoardPage() {
  const { progress } = useProgress();
  const [filter, setFilter] = useState<Status | 'все'>('все');
  const list = EVIDENCE.filter((e) => filter === 'все' || e.status === filter);
  return (
    <>
      <Sheet code="доска расследования">
        <h1>Доска расследования</h1>
        <p className="lead">Настоящие результаты проекта SO-002. Все графики — численная модель, не экспериментальные измерения. Учебные очки не влияют на научную достоверность.</p>
        <p className="muted">Синяя нить — теоретическая связь. Красная нить — проверка или риск. Карточки, связанные с ещё не пройденными миссиями, показаны частично: термины станут понятны позже.</p>
        <div className="row no-print">
          <label className="ctl" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>Статус
            <select value={filter} onChange={(e) => setFilter(e.target.value as Status | 'все')}>
              <option>все</option>{Object.keys(STATUS_MARK).map((s) => <option key={s}>{s}</option>)}
            </select></label>
          <button className="btn small" onClick={() => window.print()}>Печать карточек (A4)</button>
        </div>
      </Sheet>
      <div className="board">{list.map((e) => <EvidenceCard key={e.id} e={e} declassified={!e.unlockAfter || isCompleted(progress, e.unlockAfter)} />)}</div>
      <Sheet code="следующие операции">
        <h2>Открытые вопросы E04–E06</h2>
        <ul>
          <li><b>E04a.</b> Снимает ли второй снимок с известной добавочной маской зеркальную неоднозначность ψ₀ при том же числе фотонов?</li>
          <li><b>E04b.</b> Остаётся ли преимущество изображений после устранения поворота, смещения и масштаба?</li>
          <li><b>E05.</b> Какая физически осмысленная обратная связь (SLM ← камера) может дать нелинейную динамику?</li>
          <li><b>E06.</b> Какие нулевые гипотезы (периодичность, шум) нужно отвергнуть, прежде чем говорить о хаосе?</li>
        </ul>
      </Sheet>
    </>
  );
}

function EvidenceCard({ e, declassified }: { e: Evidence; declassified: boolean }) {
  // до рассекречивания закрашено примерно каждое третье длинное слово (игровое оформление)
  let k = 0;
  const r = (t: string) => declassified ? t : t.replace(/[^\s.,;:()]{5,}/g, (w) => (k++ % 3 === 1 ? '█'.repeat(Math.min(w.length, 8)) : w));
  return (
    <article className="evidence" aria-label={`Карточка ${e.id}`}>
      <div className="head"><span>{e.id} · {e.date}</span><span className={'status ' + statusClass(e.status)}>[{STATUS_MARK[e.status]}] {e.status}</span></div>
      <h3>{e.title}</h3>
      {!declassified && <p className="muted" style={{ fontSize: 13 }}>Частично засекречено до миссии {e.unlockAfter}.</p>}
      <dl>
        <dt>Утверждение</dt><dd>{r(e.claim)}</dd>
        <dt>Условия</dt><dd>{r(e.conditions)}</dd>
        <dt>Источник / файл</dt><dd>{e.source}</dd>
        <dt>Ограничения</dt><dd>{e.limits}</dd>
      </dl>
      {declassified && e.figure && <figure><img src={asset(e.figure.src)} alt={e.figure.caption} loading="lazy" /><figcaption>{e.figure.caption}</figcaption></figure>}
      {e.links.length > 0 && <div className="threads">Нити: {e.links.map((l) => <span key={l.to} className={l.kind === 'red' ? 'thread-red' : 'thread-blue'}>{l.kind === 'red' ? '━ красная → ' : '━ синяя → '}{l.to} </span>)}</div>}
    </article>
  );
}

/* ---------- Справочник ---------- */
export function ReferencePage() {
  const [q, setQ] = useState('');
  const terms = GLOSSARY.filter((t) => (t.term + t.meaning + t.say).toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <Sheet code="справочник">
        <h1>Справочник</h1>
        <p className="lead">Открыт всегда, независимо от XP. Для каждого символа: как произносится, что значит, единица и пример.</p>
        <label className="ctl no-print"><span>Поиск</span><input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="например, фаза" /></label>
        <div className="scroll-x" style={{ marginTop: 12 }}>
          <table className="table">
            <thead><tr><th>Символ</th><th>Читается</th><th>Значение</th><th>Единица</th><th>Пример</th><th>Миссия</th></tr></thead>
            <tbody>{terms.map((t) => <tr key={t.term}><td style={{ fontFamily: 'Georgia, serif', fontSize: 18 }}>{t.term}</td><td>{t.say}</td><td>{t.meaning}</td><td>{t.unit}</td><td>{t.example}</td><td className="mono">{t.mission}</td></tr>)}</tbody>
          </table>
        </div>
      </Sheet>
      <Sheet code="формулы">
        <h2>Формулы</h2>
        <div className="grid2">{FORMULAS.map((f) => <div key={f.name}><p className="kicker">{f.mission} · {f.name}</p><Tex tex={f.tex} block /><p className="muted">{f.meaning}</p></div>)}</div>
      </Sheet>
      <Sheet code="литература">
        <h2>Проверенные библиографические записи</h2>
        <p className="muted">Из актуального контекста проекта. Статьи полностью не разобраны; полный обзор литературы не выполнен.</p>
        <ul>{LITERATURE.map((l) => <li key={l.doi}>{l.ref} DOI: <a href={`https://doi.org/${l.doi}`} target="_blank" rel="noopener noreferrer">{l.doi}</a></li>)}</ul>
      </Sheet>
      <Sheet code="расчётные графики">
        <h2>Архив графиков</h2>
        <div className="grid2">{FIGURES.map((f) => <figure key={f.src}><img src={asset(f.src)} alt={f.caption} loading="lazy" /><figcaption>{f.caption}</figcaption></figure>)}</div>
      </Sheet>
    </>
  );
}

/* ---------- Журнал ---------- */
const SCIENCE_LOG = [
  { id: 'E01', what: 'Спектр ОУМ многомасштабных масок при одинаковом RMS фазы', result: 'Интенсивность одинакова, спектры различаются; ширина определяется энергией δ′', status: 'численно подтверждено' },
  { id: 'E02', what: 'Ансамбли случайных фаз и плотный контроль', result: 'Фазовый след ∝ ε⁴ для 3ⁿ; контроль D тривиален', status: 'численно подтверждено' },
  { id: 'E02b (Claude)', what: 'Обратная задача по счёту фотонов', result: '0,903 [0,865; 0,932] post hoc; провалы — зеркальная ветвь', status: 'передано Claude / не воспроизведено здесь' },
  { id: 'E03', what: 'Виртуальная цилиндрическая линза', result: 'Изображения ∝ ε¹, но чувствительны к повороту', status: 'численно подтверждено' },
  { id: 'E02c', what: 'Составной нуль с подгонкой ε и a', result: 'Ложные тревоги ≤ 6,8% вместо 250/250', status: 'численно подтверждено' },
  { id: 'E04a, E04b', what: 'Фазовое разнообразие; восстановление по изображениям', result: '—', status: 'план' },
  { id: 'E05, E06', what: 'Динамика и хаос', result: '—', status: 'гипотеза' },
];

export function JournalPage() {
  const { progress, update, toast } = useProgress();
  const [text, setText] = useState('');
  return (
    <>
      <Sheet code="научный журнал">
        <h1>Научный журнал проекта</h1>
        <p className="muted">Хронология исследования. Это отдельная сущность от учебного прогресса: здесь — что сделано в науке, а не сколько очков набрано.</p>
        <div className="scroll-x"><table className="table">
          <thead><tr><th>Запись</th><th>Что проверяли</th><th>Итог</th><th>Статус</th></tr></thead>
          <tbody>{SCIENCE_LOG.map((r) => <tr key={r.id}><td className="mono">{r.id}</td><td>{r.what}</td><td>{r.result}</td><td>{r.status}</td></tr>)}</tbody>
        </table></div>
      </Sheet>
      <Sheet code="мои полевые заметки">
        <h2>Мои заметки</h2>
        <label className="ctl no-print"><span>Новая заметка</span><textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={5000} /></label>
        <div className="row no-print" style={{ marginTop: 8 }}>
          <button className="btn" disabled={!text.trim()} onClick={() => { update((p) => addNote(p, text.trim())); setText(''); toast('Заметка сохранена.'); }}>Моя заметка — сохранить</button>
          <button className="btn" disabled={!progress.notes.length} onClick={() => download('so002-notes.md', '# Мои полевые заметки\n\n' + progress.notes.map((n) => `- ${n.createdAt.slice(0, 10)}${n.missionId ? ` [${n.missionId}]` : ''}: ${n.text}`).join('\n') + '\n', 'text/markdown')}>Экспорт заметок (.md)</button>
        </div>
        {progress.notes.length === 0 ? <p className="muted">Заметок пока нет.</p> : [...progress.notes].reverse().map((n) => (
          // текст пользователя выводится как обычный текст: React экранирует его, HTML не исполняется
          <FieldNote key={n.id} title={`${n.createdAt.slice(0, 10)}${n.missionId ? ' · ' + n.missionId : ''}`}><span style={{ whiteSpace: 'pre-wrap' }}>{n.text}</span></FieldNote>
        ))}
      </Sheet>
    </>
  );
}

export function download(name: string, content: string, type: string) {
  const blob = new Blob([content], { type: type + ';charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------- Прогресс: экспорт, импорт, синхронизация, сброс ---------- */
export function ProgressPage() {
  const { progress, replace, toast } = useProgress();
  const [preview, setPreview] = useState<{ p: Progress; unknown: string[] } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const xp = xpOf(progress), lv = levelOf(xp);
  const date = new Date().toISOString().slice(0, 10);

  const onFile = async (f: File) => {
    setErr(null); setPreview(null);
    const r = validateImport(await f.text());
    if (!r.ok || !r.progress) { setErr(r.error ?? 'Неизвестная ошибка'); return; }
    setPreview({ p: r.progress, unknown: r.unknownIds });
  };

  return (
    <>
      <Sheet code="личное дело / прогресс">
        <h1>Прогресс и синхронизация</h1>
        <p className="mono">Ранг {lv.level} · {lv.rank} · {xp} / {MAX_XP} XP{lv.done ? ' · курс пройден' : ''}</p>
        <SkillBars p={progress} />
        <Stamps p={progress} />
        <p className="muted" style={{ fontSize: 13 }}>Ранги: {RANKS.map((r, i) => `${i} ${r}`).join(' · ')}. Уровень = ⌊XP / 100⌋.</p>
        {storageStatus() === 'memory' && <p className="notice">Браузер не дал сохранить прогресс (приватный режим или переполнение). Прогресс живёт только до закрытия вкладки — сделай экспорт.</p>}
      </Sheet>
      <Sheet code="синхронизация">
        <h2>Синхронизация</h2>
        <p>Скачивает два файла: отчёт в Markdown (его можно вставить в чат с ChatGPT или Claude вручную) и JSON для переноса прогресса в другой браузер. Автоматической отправки куда-либо нет.</p>
        <div className="row">
          <button className="btn primary" onClick={() => { download(`so002-sync-${date}.md`, syncMarkdown(progress), 'text/markdown'); download(`so002-progress-${date}.json`, syncJson(progress), 'application/json'); toast('Скачаны отчёт .md и прогресс .json'); }}>Синхронизация</button>
          <button className="btn" onClick={() => download(`so002-progress-${date}.json`, syncJson(progress), 'application/json')}>Только экспорт JSON</button>
        </div>
        <p className="muted" style={{ fontSize: 13 }}>Хранилище браузера (localStorage) — не место для секретов: не пиши в заметки пароли и личные данные.</p>
      </Sheet>
      <Sheet code="импорт">
        <h2>Импорт прогресса</h2>
        <input ref={fileRef} type="file" accept="application/json,.json" aria-label="Файл прогресса JSON" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
        {err && <p className="feedback bad" role="alert">Файл отвергнут: {err}</p>}
        {preview && (
          <div className="notice">
            <p><b>Предпросмотр:</b> освоено {preview.p.completedIds.length} миссий ({preview.p.completedIds.join(', ') || 'нет'}), заметок {preview.p.notes.length}.</p>
            {preview.unknown.length > 0 && <p>Не засчитаны неизвестные или неготовые id: {preview.unknown.join(', ')}.</p>}
            <div className="row">
              <button className="btn primary" onClick={() => { replace(mergeProgress(progress, preview.p)); setPreview(null); toast('Прогресс объединён.'); }}>Объединить с текущим</button>
              <button className="btn danger" onClick={() => { replace(preview.p); setPreview(null); toast('Прогресс заменён.'); }}>Заменить текущий</button>
              <button className="btn" onClick={() => setPreview(null)}>Отмена</button>
            </div>
          </div>
        )}
      </Sheet>
      <Sheet code="сброс">
        <h2>Сброс прогресса</h2>
        {!confirmReset ? <button className="btn danger" onClick={() => setConfirmReset(true)}>Сбросить прогресс…</button> : (
          <div className="notice" role="alertdialog" aria-label="Подтверждение сброса">
            <p>Будут удалены все освоенные миссии, попытки и заметки в этом браузере. Отменить нельзя. Советую сначала сделать экспорт.</p>
            <div className="row">
              <button className="btn danger" onClick={() => { resetStorage(); replace(emptyProgress()); setConfirmReset(false); toast('Прогресс сброшен.'); }}>Да, сбросить</button>
              <button className="btn" onClick={() => setConfirmReset(false)}>Отмена</button>
            </div>
          </div>
        )}
      </Sheet>
    </>
  );
}
