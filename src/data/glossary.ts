// Справочник символов и терминов (свободный доступ, без XP)
export interface Term { term: string; say: string; meaning: string; unit: string; example: string; mission?: string }

export const GLOSSARY: Term[] = [
  { term: 'π', say: 'пи', meaning: 'Отношение длины окружности к диаметру, ≈ 3,14159', unit: 'безразмерное', example: 'Пол-оборота = π рад', mission: 'M001' },
  { term: 'рад', say: 'радиан', meaning: 'Угол, при котором длина дуги равна радиусу', unit: 'единица угла', example: '360° = 2π рад', mission: 'M001' },
  { term: 'φ', say: 'фи', meaning: 'Азимутальный угол вокруг центра пучка', unit: 'рад', example: 'φ = π/2 — направление вверх', mission: 'M001' },
  { term: 'x, y', say: 'икс, игрек', meaning: 'Декартовы координаты точки', unit: 'единицы длины (например, w)', example: '(3, 4)', mission: 'M002' },
  { term: 'r', say: 'эр', meaning: 'Расстояние от центра: √(x² + y²)', unit: 'как у x, y', example: 'Для (3,4) r = 5', mission: 'M002' },
  { term: 'bⁿ', say: 'бэ в степени эн', meaning: 'b, умноженное само на себя n раз', unit: 'как у b', example: '3³ = 27', mission: 'M003' },
  { term: 'f(x)', say: 'эф от икс', meaning: 'Функция — правило «вход → один выход»', unit: '—', example: 'f(x) = x², f(−2) = 4', mission: 'M004' },
  { term: 'sin, cos', say: 'синус, косинус', meaning: 'Проекции стрелки единичной длины на оси y и x', unit: 'безразмерные, от −1 до 1', example: 'cos 0 = 1, sin(π/2) = 1', mission: 'M005' },
  { term: 'A', say: 'а', meaning: 'Амплитуда колебания', unit: 'как у функции', example: 'A cos x колеблется от −A до A', mission: 'M006' },
  { term: 'k', say: 'ка', meaning: 'Частота: число колебаний на 2π', unit: 'безразмерное', example: 'cos(3φ) — три колебания за оборот', mission: 'M006' },
  { term: 'θ', say: 'тэта', meaning: 'Фаза, сдвиг колебания', unit: 'рад', example: 'cos(x + π/2) = −sin x', mission: 'M006' },
  { term: "f′(x)", say: 'эф штрих', meaning: 'Производная — наклон графика в точке', unit: 'ед. y / ед. x', example: "(x²)′ = 2x", mission: 'M007' },
  { term: 'Σ', say: 'сигма', meaning: 'Знак суммы', unit: '—', example: 'Σ_{n=0}^{2} 3ⁿ = 1 + 3 + 9 = 13', mission: 'M008' },
  { term: '∫', say: 'интеграл', meaning: 'Площадь под графиком, «непрерывная сумма»', unit: 'ед. y × ед. x', example: '∫₀² x dx = 2', mission: 'M008' },
  { term: 'RMS', say: 'эр-эм-эс', meaning: 'Среднеквадратичное значение', unit: 'как у величины', example: 'RMS(A cos kφ) = A/√2', mission: 'M008' },
  { term: 'i', say: 'и (мнимая единица)', meaning: 'Число, для которого i² = −1', unit: 'безразмерное', example: 'i·i = −1', mission: 'M009' },
  { term: 'ℓ', say: 'эль', meaning: 'Топологический заряд вихря — сколько оборотов фазы на круг', unit: 'целое безразмерное', example: 'ℓ = 1: фаза растёт на 2π за оборот', mission: 'M013' },
  { term: 'ОУМ', say: 'о-у-эм', meaning: 'Орбитальный угловой момент света; у чистой моды ℓ — ℓℏ на фотон', unit: 'ℏ на фотон', example: 'P(−1) = 0,25; P(1) = 0,75 → среднее 0,5', mission: 'M015' },
  { term: 'P_m', say: 'пэ эм', meaning: 'Доля мощности в азимутальной моде m (сумма по радиальным порядкам), не спектр LG(p,m)', unit: 'безразмерная доля', example: 'ΣP_m = 1', mission: 'M019' },
  { term: 'S', say: 'эс', meaning: 'Энтропия спектра −ΣP log₂P — мера «разброса», не пропускная способность канала', unit: 'бит', example: 'Чистая мода: S = 0', mission: 'M020' },
  { term: 'TV', say: 'тэ-вэ', meaning: 'Расстояние полной вариации ½Σ|P − Q| между распределениями', unit: 'безразмерное, 0…1', example: 'Одинаковые спектры: TV = 0', mission: 'M020' },
  { term: 'ε', say: 'эпсилон', meaning: 'Общая сила фазовой маски', unit: 'рад', example: 'В E01 ε = 0,5', mission: 'M023' },
  { term: 'ψₙ', say: 'пси эн', meaning: 'Замыкающая фаза θₙ₊₁ − 3θₙ; только от неё зависит спектр', unit: 'рад', example: 'При θ = 0 все ψ = 0', mission: 'M024' },
  { term: 'W', say: 'дубль-вэ', meaning: 'Минимальный вес резонанса — нижняя граница порядка ε фазовой чувствительности', unit: 'целое', example: 'Для 3ⁿ W = 4', mission: 'M024' },
  { term: 'λ (Ляпунов)', say: 'лямбда', meaning: 'Средняя скорость экспоненциального разбегания близких траекторий', unit: '1/шаг', example: 'λ > 0 — признак хаоса модели', mission: 'M027' },
];

export interface FormulaCard { tex: string; name: string; meaning: string; mission: string }
export const FORMULAS: FormulaCard[] = [
  { tex: '\\varphi_{rad}=\\varphi_{deg}\\,\\pi/180', name: 'Градусы → радианы', meaning: 'Умножь градусы на π/180', mission: 'M001' },
  { tex: 'r=\\sqrt{x^2+y^2}', name: 'Расстояние от центра', meaning: 'Теорема Пифагора', mission: 'M002' },
  { tex: 'b^n=b\\cdot b\\cdots b', name: 'Степень', meaning: 'n множителей b', mission: 'M003' },
  { tex: '\\cos^2\\varphi+\\sin^2\\varphi=1', name: 'Основное тождество', meaning: 'Пифагор для стрелки длины 1', mission: 'M005' },
  { tex: 'y=A\\cos(kx+\\theta),\\ T=2\\pi/k', name: 'Гармоника', meaning: 'Амплитуда, частота, фаза', mission: 'M006' },
  { tex: "(x^2)'=2x", name: 'Производная квадрата', meaning: 'Наклон y = x² в точке x', mission: 'M007' },
  { tex: '\\mathrm{RMS}=\\sqrt{\\tfrac1N\\sum y_j^2}', name: 'Среднеквадратичное', meaning: 'Квадрат → среднее → корень', mission: 'M008' },
  { tex: 'U=A(r)\\,e^{i(\\ell\\varphi+\\delta(\\varphi))}', name: 'Поле SO-002', meaning: 'Вихрь с зарядом ℓ и фазовой маской δ', mission: 'M013' },
  { tex: '\\delta=\\varepsilon\\sum_{n=0}^{N}a^n\\cos(b^n\\varphi+\\theta_n)', name: 'Многомасштабная маска', meaning: 'Конечная сумма — не доказанный фрактал', mission: 'M023' },
  { tex: 'P_m=|c_m|^2,\\ c_m=\\tfrac{1}{2\\pi}\\int_0^{2\\pi}g\\,e^{-im\\varphi}d\\varphi', name: 'Азимутальный спектр ОУМ', meaning: 'Доли мощности по модам m', mission: 'M019' },
  { tex: '\\mathrm{TV}=\\tfrac12\\sum_m|P_m-Q_m|', name: 'Полная вариация', meaning: 'Расстояние между спектрами', mission: 'M020' },
  { tex: 'D=\\log N/\\log(1/s)', name: 'Размерность самоподобия', meaning: 'N копий, уменьшенных в 1/s раз', mission: 'M022' },
  { tex: 'x_{n+1}=r\\,x_n(1-x_n)', name: 'Логистическое отображение', meaning: 'Учебная модель обратной связи', mission: 'M025' },
];
