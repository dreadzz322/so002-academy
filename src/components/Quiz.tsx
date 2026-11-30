// Испытание: вопросы с выбором и числовые; объяснение после ответа, две подсказки, без штрафов
import { useState } from 'react';
import type { Question, Attempt } from '../types';
import { checkNumeric } from '../lib/numeric';

export function QuestionBox({ q, index, attempt, onAnswer }: {
  q: Question; index: number; attempt?: Attempt;
  onAnswer: (correct: boolean, hintsUsed: number) => void;
}) {
  const [choice, setChoice] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [hints, setHints] = useState(0);
  const [fb, setFb] = useState<{ kind: 'ok' | 'bad' | 'hint'; text: string } | null>(null);
  const solved = attempt?.solved;
  const name = `q-${index}`;

  const submit = () => {
    if (q.kind === 'numeric') {
      const r = checkNumeric(text, q.answer, q.tolerance, q.unit);
      if (r.error) { setFb({ kind: 'hint', text: r.error }); return; } // формат — не ошибка, попытка не засчитывается
      onAnswer(r.correct, hints);
      setFb(r.correct ? { kind: 'ok', text: 'Верно. ' + q.explanation } : { kind: 'bad', text: `Пока не так (ты ввёл ${String(r.value).replace('.', ',')}). ${q.explanation} Попробуй ещё раз — ошибки не отнимают очков.` });
    } else {
      if (choice === null) { setFb({ kind: 'hint', text: 'Сначала выбери вариант.' }); return; }
      const correct = choice === q.correctIndex;
      onAnswer(correct, hints);
      const why = !correct && q.wrongWhy?.[choice] ? q.wrongWhy[choice] + ' ' : '';
      setFb(correct ? { kind: 'ok', text: 'Верно. ' + q.explanation } : { kind: 'bad', text: `Не совсем. ${why}${q.explanation} Можно ответить снова.` });
    }
  };

  return (
    <div className="question">
      <fieldset>
        <legend>{index + 1}. {q.question} {solved && <span className="solved-mark">· решено</span>}</legend>
        {q.kind === 'numeric' ? (
          <div className="row">
            <label className="sr-only" htmlFor={name}>Ответ</label>
            <input id={name} type="text" inputMode="decimal" value={text} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder={q.unit ? `число, ${q.unit}` : 'число, например 0,5'} />
            {q.unit && <span className="muted">{q.unit}</span>}
          </div>
        ) : (
          q.options.map((o, i) => (
            <label key={i} className="option">
              <input type="radio" name={name} checked={choice === i} onChange={() => setChoice(i)} /> {o}
            </label>
          ))
        )}
      </fieldset>
      <div className="row" style={{ marginTop: 8 }}>
        <button className="btn primary small" onClick={submit}>Проверить</button>
        <button className="btn small" onClick={() => { const h = Math.min(2, hints + 1); setHints(h); setFb({ kind: 'hint', text: h === 1 ? 'Подсказка 1: ' + q.hint : 'Подсказка 2: ' + (q.hint2 ?? q.hint) }); }} disabled={hints >= 2}>
          {hints === 0 ? 'Подсказка' : hints === 1 ? 'Ещё подсказка' : 'Подсказки открыты'}
        </button>
      </div>
      {fb && <div className={'feedback ' + fb.kind} role="status" aria-live="polite">{fb.text}</div>}
      {hints >= 1 && fb?.kind !== 'hint' && <p className="muted" style={{ fontSize: 13 }}>Подсказка 1: {q.hint}{hints >= 2 && q.hint2 ? ` · Подсказка 2: ${q.hint2}` : ''}</p>}
    </div>
  );
}
