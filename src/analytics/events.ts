/**
 * Игровые события для Яндекс.Метрики.
 *
 * Каждое имя — это отдельная «цель» (goal), которую нужно создать
 * в интерфейсе Метрики с точно таким же названием.
 * Список целей и шаги настройки: см. ANALYTICS.md.
 */
import { reachGoal } from './metrika';

/** Имена целей. Держим их в одном месте, чтобы не опечататься в коде. */
export const GameEvent = {
  /** Игрок выбрал управление и начал забег. */
  GameStart: 'game_start',
  /** Забег закончился (кончились жизни). */
  GameOver: 'game_over',
  /** Выбрана схема управления. */
  ControlSelected: 'control_selected',
  /** Выбран тип стрельбы. */
  ShotSelected: 'shot_selected',
  /** Выбрано усложнение. */
  DifficultySelected: 'difficulty_selected',
  /** Выбрана активная способность. */
  AbilitySelected: 'ability_selected',
  /** Способность применена в бою. */
  AbilityUsed: 'ability_used',
  /** Сила достигла максимума. */
  PowerMax: 'power_max',
} as const;

export type GameEventName = (typeof GameEvent)[keyof typeof GameEvent];

/**
 * Отправить игровое событие в Метрику.
 * Если счётчик не подключён (нет VITE_YM_COUNTER_ID), вызов ничего не делает.
 */
export function trackEvent(event: GameEventName, params?: Record<string, unknown>): void {
  reachGoal(event, params);
}
