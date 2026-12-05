import { useState } from 'react';
import { ProgressProvider, useProgress, useRoute, href } from './state';
import { xpOf, levelOf, MAX_XP } from './lib/progress';
import { MissionPage } from './pages/MissionPage';
import { FinalPage } from './pages/FinalPage';
import { HomePage, MapPage, LabPage, BoardPage, ReferencePage, JournalPage, ProgressPage } from './pages/pages';

const NAV = [
  ['', 'Дело SO-002', '00'], ['map', 'Карта навыков', '01'], ['lab', 'Лаборатория', '02'],
  ['board', 'Доска расследования', '03'], ['reference', 'Справочник', '04'], ['journal', 'Журнал', '05'], ['progress', 'Прогресс и синхронизация', '06'],
];

function Shell() {
  const route = useRoute();
  const { progress } = useProgress();
  const [open, setOpen] = useState(false);
  const xp = xpOf(progress), lv = levelOf(xp);
  const page = route[0] ?? '';
  let content;
  switch (page) {
    case '': content = <HomePage />; break;
    case 'map': content = <MapPage />; break;
    case 'mission': content = <MissionPage id={route[1] ?? 'M001'} key={route[1]} />; break;
    case 'final': content = <FinalPage id={route[1] ?? 'F1'} key={route[1]} />; break;
    case 'lab': content = <LabPage simId={route[1]} key={route[1] ?? 'lab'} />; break;
    case 'board': content = <BoardPage />; break;
    case 'reference': content = <ReferencePage />; break;
    case 'journal': content = <JournalPage />; break;
    case 'progress': content = <ProgressPage />; break;
    default: content = <section className="sheet"><h1>Страница не найдена</h1><a href={href('')}>На главную</a></section>;
  }
  const current = page === 'mission' || page === 'final' ? 'map' : page;
  return (
    <div className="app">
      <a href="#main" className="sr-only">К содержанию</a>
      <header className="topbar">
        <b>SO-002 · Academy</b>
        <span className="mono" style={{ fontSize: 12 }}>{xp} XP</span>
        <button onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="sidenav">{open ? 'Закрыть' : 'Меню'}</button>
      </header>
      <aside className={'side' + (open ? ' open' : '')} id="sidenav">
        <div className="brand">АРХИВ / SO-001 + SO-002<b>Secret Lab Academy</b></div>
        <nav aria-label="Основная навигация" onClick={() => setOpen(false)}>
          {NAV.map(([r, t, k]) => <a key={r} href={href(r)} aria-current={current === r ? 'page' : undefined}><span className="k">{k}</span>{t}</a>)}
        </nav>
        <div className="mini">
          <div>Ранг {lv.level}: {lv.rank}</div>
          <div className="xpbar" aria-hidden="true"><i style={{ width: `${(100 * xp) / MAX_XP}%` }} /></div>
          <div className="mono" style={{ fontSize: 12 }}>{xp} / {MAX_XP} XP{lv.done ? ' · курс пройден' : ''}</div>
          <p style={{ fontSize: 12, opacity: .75, marginTop: 14 }}>Рабочий архив · не лабораторные данные</p>
        </div>
      </aside>
      <main className="main" id="main">{content}</main>
    </div>
  );
}

export function App() {
  return <ProgressProvider><Shell /></ProgressProvider>;
}
