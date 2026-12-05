// Итоговое дело главы: история + 4 задачи, связывающие уроки главы с SO-002. Без XP, с печатью «Глава закрыта».
import { FINAL_BY_ID } from '../data/finals';
import { CURRICULUM, CHAPTERS, ROMAN } from '../data/curriculum';
import { useProgress, href } from '../state';
import { Sheet, FieldNote } from '../components/ui';
import { QuestionBox } from '../components/Quiz';
import { finalSolved, finalUnlocked, recordFinal, isCompleted } from '../lib/progress';

export function FinalPage({ id }: { id: string }) {
  const { progress, update, toast } = useProgress();
  const f = FINAL_BY_ID[id];
  if (!f) return <Sheet code="404"><h1>Дело не найдено</h1><a href={href('map')}>К карте</a></Sheet>;
  const unlocked = finalUnlocked(progress, id);
  const solved = finalSolved(progress, id);
  const missions = CURRICULUM.filter((c) => c.chapter === f.chapter);
  const attempts = progress.attempts[id] ?? {};
  const solvedCount = f.questions.filter((_, i) => attempts[String(i)]?.solved).length;

  const onAnswer = (qi: number) => (correct: boolean, hints: number) => {
    const n = recordFinal(progress, id, qi, correct, hints);
    if (!solved && finalSolved(n, id)) toast(`Глава ${ROMAN[f.chapter - 1]} закрыта: печать поставлена в личное дело.`);
    update((p) => recordFinal(p, id, qi, correct, hints));
  };

  return (
    <>
      <Sheet code={`SO-002 / итоговое дело ${f.id}`} right={solved ? 'Глава закрыта' : unlocked ? 'Открыто' : 'Закрыто'}>
        <p className="kicker">Глава {ROMAN[f.chapter - 1]} · {CHAPTERS[f.chapter - 1]} · итоговое дело</p>
        <h1>{f.title}</h1>
        {!unlocked && (
          <div className="notice" role="note">
            Дело откроется, когда будут освоены все миссии главы:{' '}
            {missions.map((m, i) => <span key={m.id}>{i ? ', ' : ''}<a href={href('mission', m.id)}>{m.id}</a>{isCompleted(progress, m.id) ? ' ✓' : ''}</span>)}.
            Читать можно, но ответы не засчитываются.
          </div>
        )}
        <p className="lead">{f.story}</p>
        <p className="muted" style={{ fontSize: 14 }}>За итоговое дело XP не начисляется — шкала опыта считается только по миссиям. Наградой служит печать «Глава закрыта». Подсказки и повторы разрешены.</p>
      </Sheet>
      <Sheet code={`${f.id} / задачи`} right={`${solvedCount} из ${f.questions.length} раскрыто`}>
        {f.questions.map((q, i) => (
          <QuestionBox key={i} q={q} index={i} attempt={attempts[String(i)]} onAnswer={unlocked ? onAnswer(i) : () => toast('Дело закрыто: сначала освой миссии главы.')} />
        ))}
        {solved && <>
          <p><span className="stamp">Глава {ROMAN[f.chapter - 1]} закрыта</span></p>
          <FieldNote title="Вердикт">{f.verdict}</FieldNote>
        </>}
        <div className="row no-print" style={{ marginTop: 10 }}>
          <a className="btn" href={href('map')}>К карте</a>
          {solved && f.chapter < 8 && <a className="btn primary" href={href('mission', CURRICULUM.find((c) => c.chapter === f.chapter + 1)!.id)}>Глава {ROMAN[f.chapter]}</a>}
        </div>
      </Sheet>
    </>
  );
}
