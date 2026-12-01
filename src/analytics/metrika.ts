/**
 * Яндекс.Метрика: подключение счётчика и отправка целей.
 *
 * Номер счётчика берётся из переменной окружения VITE_YM_COUNTER_ID:
 * - локально — из файла .env.local;
 * - на GitHub Pages — из секрета репозитория (см. .github/workflows/deploy.yml).
 *
 * Если переменная не задана, модуль ничего не делает: локальная игра
 * остаётся без сетевых запросов к Метрике.
 */

/** Номер счётчика. NaN, если переменная окружения не задана. */
const COUNTER_ID = Number(import.meta.env.VITE_YM_COUNTER_ID);

/** Что включает счётчик при инициализации. */
const INIT_OPTIONS = {
  clickmap: true,
  trackLinks: true,
  accurateTrackBounce: true,
  webvisor: true,
} as const;

interface YmQueue {
  (...args: unknown[]): void;
  /** Очередь вызовов до загрузки tag.js. */
  a?: unknown[][];
  /** Метка времени создания очереди. */
  l?: number;
}

declare global {
  interface Window {
    ym?: YmQueue;
  }
}

let initialized = false;

/** Ставит заглушку очереди, грузит tag.js и инициализирует счётчик. */
function loadCounter(counterId: number): void {
  const w = window;

  if (!w.ym) {
    const queue: unknown[][] = [];
    const stub = (...args: unknown[]): void => {
      queue.push(args);
    };
    w.ym = stub as YmQueue;
    w.ym.a = queue;
    w.ym.l = Date.now();
  }

  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://mc.yandex.ru/metrika/tag.js';
  document.head.appendChild(script);

  w.ym(counterId, 'init', INIT_OPTIONS);
}

/** Вызывать один раз при старте приложения. */
export function initMetrika(): void {
  if (initialized || !Number.isFinite(COUNTER_ID) || COUNTER_ID <= 0) {
    return;
  }
  initialized = true;
  loadCounter(COUNTER_ID);
}

/**
 * Отправка цели: reachGoal('game_start'), reachGoal('level_clear', { level: 3 }).
 * Цели нужно заранее создать в интерфейсе Метрики с такими же именами.
 */
export function reachGoal(goal: string, params?: Record<string, unknown>): void {
  if (!initialized) {
    return;
  }
  window.ym?.(COUNTER_ID, 'reachGoal', goal, params);
}
