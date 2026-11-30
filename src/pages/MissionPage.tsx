// Экран миссии: загадка → аналогия → объяснение → модель → формула → пример → испытание → разбор ошибок → полевая заметка
import { useState } from 'react';
import { MISSION_BY_ID } from '../data/missions';
import { CURRICULUM, CHAPTERS, ROMAN, prerequisitesOf } from '../data/curriculum';
import { useProgress, href } from '../state';
import { Tex, Sheet, FieldNote } from '../components/ui';
import { QuestionBox } from '../components/Quiz';
import { SIM_BY_ID } from '../components/sims';
import { addNote, isCompleted, isReady, isUnlocked, recordAnswer, XP_PER_MISSION, nextMission } from '../lib/progress';

const SECTIONS = ['Загадка', 'Аналогия', 'Объяснение', 'Модель', 'Формула', 'Пример', 'Испытание', 'Ошибки', 'Заметка'];

export function MissionPage({ id }: { id: string }) {
  const { progress, update, toast } = useProgress();
  const entry = CURRICULUM.find((c) => c.id === id);
  const [note, setNote] = useState('');
  const [simpler, setSimpler] = useState(false);
  if (!entry) return <Sheet code="404"><h1>Миссия не найдена</h1><a href={href('map')}>К карте</a></Sheet>;

  const mission = MISSION_BY_ID[id];
  const prereq = prerequisitesOf(id)[0];
  if (!isReady(id) || !mission) {
    return (
      <Sheet code={`SO-002 / ${id}`}>
        <p className="kicker">Глава {ROMAN[entry.chapter - 1]} · {CHAPTERS[entry.chapter - 1]}</p>
        <h1>{entry.title}</h1>
        <p><span className="stamp">Материал в разработке</span></p>
        <p className="lead">Урок для этой миссии ещё не написан. Мы не показываем пустую страницу как готовую, и XP за неё не начисляется.</p>
        <p><b>Что будет изучено:</b> {entry.outcome}.<br /><b>Задание:</b> {entry.task}.</p>
        <p className="muted">Справочник и архив открыты всегда.</p>
        <a className="btn" href={href('map')}>К карте расследования</a>
      </Sheet>
    );
  }
  const unlocked = isUnlocked(progress, id);
  const done = isCompleted(progress, id);
  const attempts = progress.attempts[id] ?? {};
  const solvedCount = mission.questions.filter((_, i) => attempts[String(i)]?.solved).length;
  const sim = SIM_BY_ID[mission.simulation.id];

  const onAnswer = (qi: number) => (correct: boolean, hints: number) => {
    const n = recordAnswer(progress, id, qi, correct, hints);
    if (!done && isCompleted(n, id)) toast(`Миссия ${id} освоена: +${XP_PER_MISSION} XP. Новая улика может открыться в архиве.`);
    update((p) => recordAnswer(p, id, qi, correct, hints));
  };
  const next = nextMission(progress);

  return (
    <>
      <Sheet code={`SO-002 / ${id}`} right={done ? 'Освоено' : unlocked ? 'Открыто' : 'Закрыто'}>
        <p className="kicker">Глава {ROMAN[entry.chapter - 1]} · {CHAPTERS[entry.chapter - 1]} · {mission.skills.join(', ')}</p>
        <h1>{mission.title}</h1>
        {!unlocked && (
          <div className="notice" role="note">
            Миссия ещё закрыта: сначала освой <a href={href('mission', prereq)}>{prereq}</a>. Читать можно, но ответы здесь не засчитываются и XP не начисляется.
          </div>
        )}
        <nav aria-label="Разделы миссии"><ul className="steps">{SECTIONS.map((s, i) => <li key={s}><a href={`#/mission/${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(`sec-${i}`)?.scrollIntoView({ behavior: 'smooth' }); }}>{i + 1}. {s}</a></li>)}</ul></nav>

        <div id="sec-0" className="label">1 · Загадка</div>
        <p className="lead">{mission.hook}</p>

        <div id="sec-1" className="label">2 · Простая аналогия</div>
        <p>{mission.intuition}</p>
        {mission.simpler && (
          <>
            <button className="btn small" onClick={() => setSimpler((v) => !v)} aria-expanded={simpler}>{simpler ? 'Скрыть' : 'Объясни ещё проще'}</button>
            {simpler && <p className="fieldnote" style={{ fontStyle: 'normal' }}>{mission.simpler}</p>}
          </>
        )}

        <div id="sec-2" className="label">3 · Объяснение</div>
        <p>{mission.explanation ?? mission.intuition}</p>
      </Sheet>

      <Sheet code={`${id} / модель`}>
        <div id="sec-3" className="label">4 · Управляемая модель</div>
        <p><b>Задание:</b> {mission.simulation.task}</p>
        {sim ? sim.render(mission.simulation.initial) : <p className="muted">Модель недоступна.</p>}
        <p className="muted" style={{ fontSize: 13 }}>Модель — для понимания, очки за неё не начисляются.</p>
      </Sheet>

      <Sheet code={`${id} / формула`}>
        <div id="sec-4" className="label">5 · Формула с расшифровкой</div>
        <Tex tex={mission.formula} block />
        {mission.readAloud && <p className="muted">Читается: {mission.readAloud}</p>}
        <table className="symbols"><tbody>{mission.symbols.map(([s, m]) => <tr key={s}><td>{s}</td><td>{m}</td></tr>)}</tbody></table>

        <div id="sec-5" className="label">6 · Решённый пример</div>
        <p>{mission.example}</p>

        <details className="layer"><summary>Связь с исследованием SO-002</summary><p>{mission.researchLink}</p></details>
      </Sheet>

      <Sheet code={`${id} / испытание`} right={`${solvedCount} из ${mission.questions.length} решено`}>
        <div id="sec-6" className="label">7 · Самостоятельное испытание</div>
        <p className="muted">Миссия засчитывается, когда решены все вопросы. Подсказки и повторные попытки разрешены, ошибки очков не отнимают. Числа можно писать с запятой.</p>
        {mission.questions.map((q, i) => (
          <QuestionBox key={i} q={q} index={i} attempt={attempts[String(i)]} onAnswer={unlocked ? onAnswer(i) : () => toast('Миссия закрыта: ответ не засчитан.')} />
        ))}
        {done && <p><span className="stamp blue">Освоено · +{XP_PER_MISSION} XP</span></p>}

        <div id="sec-7" className="label">8 · Разбор типичных ошибок</div>
        {mission.errors?.length ? <ul>{mission.errors.map((e) => <li key={e}>{e}</li>)}</ul> : <p className="muted">—</p>}
        {prereq && <a className="btn small" href={href('mission', prereq)}>Повторить предыдущий навык ({prereq})</a>}
      </Sheet>

      <Sheet code={`${id} / полевая заметка`}>
        <div id="sec-8" className="label">9 · Полевая заметка</div>
        <FieldNote>{mission.fieldNote}</FieldNote>
        <label className="ctl no-print" style={{ marginTop: 12 }}>
          <span>Моя заметка к этой миссии (сохраняется в журнал, экспортируется при синхронизации)</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={5000} />
        </label>
        <div className="row no-print" style={{ marginTop: 8 }}>
          <button className="btn" disabled={!note.trim()} onClick={() => { update((p) => addNote(p, note.trim(), id)); setNote(''); toast('Заметка сохранена в журнал.'); }}>Сохранить заметку</button>
          {done && next && next !== id && <a className="btn primary" href={href('mission', next)}>Следующая миссия: {next}</a>}
          {done && !next && <a className="btn primary" href={href('map')}>К карте</a>}
        </div>
      </Sheet>
    </>
  );
}
