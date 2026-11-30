// Общие типы сайта
export type Skill = 'математика' | 'оптика' | 'фракталы' | 'хаос' | 'моделирование';
export const SKILLS: Skill[] = ['математика', 'оптика', 'фракталы', 'хаос', 'моделирование'];

export interface ChoiceQuestion {
  kind?: 'choice';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  hint: string;
  hint2?: string;
  /** пояснение для каждого неверного варианта (необязательно) */
  wrongWhy?: Record<number, string>;
}

export interface NumericQuestion {
  kind: 'numeric';
  question: string;
  answer: number;
  /** абсолютный допуск */
  tolerance: number;
  /** ожидаемая единица (например «°» или «рад»), если есть */
  unit?: string;
  explanation: string;
  hint: string;
  hint2?: string;
}

export type Question = ChoiceQuestion | NumericQuestion;

export interface Mission {
  id: string;
  title: string;
  xp: number;
  prerequisites: string[];
  skills: Skill[];
  hook: string;
  intuition: string;
  formula: string;
  symbols: [string, string][];
  example: string;
  simulation: { id: string; initial?: unknown; task: string };
  questions: Question[];
  fieldNote: string;
  researchLink: string;
  /** дополнительные слои (пишутся отдельно от импортированного JSON) */
  explanation?: string;
  simpler?: string;
  errors?: string[];
  /** «Как читать формулу вслух» */
  readAloud?: string;
}

export interface CurriculumEntry {
  id: string;
  title: string;
  outcome: string;
  task: string;
  skills: Skill[];
  chapter: number;
}

export interface Note {
  id: string;
  missionId?: string;
  text: string;
  createdAt: string;
}

export interface Attempt {
  tries: number;
  solved: boolean;
  hintsUsed: number;
}

export interface Progress {
  version: 1;
  completedIds: string[];
  attempts: Record<string, Record<string, Attempt>>;
  notes: Note[];
  currentId: string;
  updatedAt: string;
}
