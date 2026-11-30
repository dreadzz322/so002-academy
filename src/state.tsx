// Глобальное состояние: прогресс + сохранение, простой hash-роутер.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Progress } from './types';
import { load, save } from './lib/progress';

interface Ctx {
  progress: Progress;
  update: (fn: (p: Progress) => Progress) => void;
  replace: (p: Progress) => void;
  toast: (msg: string) => void;
}
const ProgressCtx = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(() => load());
  const [msg, setMsg] = useState<string | null>(null);

  const update = useCallback((fn: (p: Progress) => Progress) => {
    setProgress((p) => { const n = fn(p); if (n !== p) save(n); return n; });
  }, []);
  const replace = useCallback((p: Progress) => { save(p); setProgress(p); }, []);
  const toast = useCallback((m: string) => { setMsg(m); window.setTimeout(() => setMsg(null), 3500); }, []);

  return (
    <ProgressCtx.Provider value={{ progress, update, replace, toast }}>
      {children}
      {msg && <div className="toast" role="status">{msg}</div>}
    </ProgressCtx.Provider>
  );
}

export function useProgress(): Ctx {
  const c = useContext(ProgressCtx);
  if (!c) throw new Error('ProgressProvider отсутствует');
  return c;
}

/** Hash-маршрут: «#/mission/M001» → ['mission', 'M001']. Работает на GitHub Pages без серверных правил. */
export function useRoute(): string[] {
  const parse = () => window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [route, setRoute] = useState<string[]>(parse);
  useEffect(() => {
    const on = () => { setRoute(parse()); try { window.scrollTo(0, 0); } catch { /* нет прокрутки (тестовая среда) */ } };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export const href = (...parts: string[]) => '#/' + parts.join('/');
