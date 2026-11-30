// Тесты интерфейса: полный проход M001 в настоящем компоненте, объяснение при ошибке
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { App } from '../src/App';

beforeEach(() => { cleanup(); localStorage.clear(); window.location.hash = '#/mission/M001'; });

function answer(qIndex: number, optionText: string) {
  const questions = document.querySelectorAll('.question');
  const q = questions[qIndex] as HTMLElement;
  const label = [...q.querySelectorAll('label.option')].find((l) => l.textContent?.trim() === optionText) as HTMLElement;
  fireEvent.click(label.querySelector('input')!);
  fireEvent.click([...q.querySelectorAll('button')].find((b) => b.textContent === 'Проверить')!);
  return q;
}

describe('интерфейс миссии', () => {
  it('3) неверный ответ даёт объяснение, а не только отметку', () => {
    render(<App />);
    const q = answer(0, 'π');
    expect(q.querySelector('.feedback.bad')?.textContent).toContain('360×π/180=2π');
  });

  it('1) полный цикл M001 через интерфейс: +25 XP и сохранение после «перезагрузки»', () => {
    const { unmount } = render(<App />);
    answer(0, '2π'); answer(1, '180°'); answer(2, '4π');
    expect(screen.getAllByText(/Освоено · \+25 XP/).length).toBeGreaterThan(0);
    unmount();
    render(<App />); // новый монтаж читает localStorage — как перезагрузка страницы
    expect(screen.getAllByText(/25 \/ 800 XP/).length).toBeGreaterThan(0);
  });

  it('подсказки 1 и 2 открываются по очереди', () => {
    render(<App />);
    const q = document.querySelectorAll('.question')[0] as HTMLElement;
    const hintBtn = () => [...q.querySelectorAll('button')].find((b) => b.textContent?.includes('одсказк'))!;
    fireEvent.click(hintBtn());
    expect(q.textContent).toContain('Подсказка 1');
    fireEvent.click(hintBtn());
    expect(q.textContent).toContain('Подсказка 2');
  });
});
