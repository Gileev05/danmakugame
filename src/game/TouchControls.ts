import Phaser from 'phaser';
import {
  PLAYFIELD_WIDTH,
  TOUCH_JOYSTICK_REGION_RATIO,
  TOUCH_JOYSTICK_RADIUS,
  TOUCH_JOYSTICK_KNOB_RADIUS,
  TOUCH_JOYSTICK_HINT_X,
  TOUCH_JOYSTICK_HINT_Y,
  TOUCH_FIRE_BUTTON_X,
  TOUCH_FIRE_BUTTON_Y,
  TOUCH_FIRE_BUTTON_RADIUS,
  TOUCH_ABILITY_BUTTON_X,
  TOUCH_ABILITY_BUTTON_Y,
  TOUCH_ABILITY_BUTTON_RADIUS,
  TOUCH_CONTROL_COLOR,
  TOUCH_FIRE_COLOR,
  TOUCH_ABILITY_COLOR,
  TOUCH_HIT_PADDING,
} from './constants';

/**
 * Экранные элементы управления для телефона.
 *
 * - Плавающий джойстик в левой части поля отвечает за движение.
 * - Кнопка «Огонь» и кнопка «Умение» справа — за стрельбу и активную способность.
 *
 * Класс только собирает состояние (вектор движения, флаги нажатий), а читают его
 * Player, ShotSystem и GameScene. Сами объекты Phaser не интерактивны: попадание
 * по кнопкам считаем вручную, чтобы не зависеть от хит-областей фигур.
 */
export class TouchControls {
  private scene: Phaser.Scene;
  private enabled = false;

  private joystickGfx: Phaser.GameObjects.Graphics;
  private fireButton: Phaser.GameObjects.Arc;
  private fireLabel: Phaser.GameObjects.Text;
  private abilityButton: Phaser.GameObjects.Arc;
  private abilityLabel: Phaser.GameObjects.Text;

  private moveX = 0;
  private moveY = 0;
  private firing = false;

  // Кнопку способности держим «нажатой» пару кадров после тапа,
  // чтобы AbilityManager точно поймал новое нажатие.
  private abilityPhysicalDown = false;
  private abilityHoldFrames = 0;

  private joystickPointerId = -1;
  private joystickBaseX = 0;
  private joystickBaseY = 0;
  private joystickKnobX = 0;
  private joystickKnobY = 0;

  private firePointerId = -1;
  private abilityPointerId = -1;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    this.joystickGfx = scene.add.graphics().setDepth(10);

    this.fireButton = scene.add
      .circle(TOUCH_FIRE_BUTTON_X, TOUCH_FIRE_BUTTON_Y, TOUCH_FIRE_BUTTON_RADIUS, TOUCH_FIRE_COLOR, 0.2)
      .setStrokeStyle(3, TOUCH_FIRE_COLOR, 0.9)
      .setDepth(10);
    this.fireLabel = scene.add
      .text(TOUCH_FIRE_BUTTON_X, TOUCH_FIRE_BUTTON_Y, 'ОГОНЬ', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
        color: '#facc15',
      })
      .setOrigin(0.5)
      .setDepth(11);

    this.abilityButton = scene.add
      .circle(
        TOUCH_ABILITY_BUTTON_X,
        TOUCH_ABILITY_BUTTON_Y,
        TOUCH_ABILITY_BUTTON_RADIUS,
        TOUCH_ABILITY_COLOR,
        0.2,
      )
      .setStrokeStyle(3, TOUCH_ABILITY_COLOR, 0.9)
      .setDepth(10);
    this.abilityLabel = scene.add
      .text(TOUCH_ABILITY_BUTTON_X, TOUCH_ABILITY_BUTTON_Y, 'УМЕНИЕ', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '13px',
        color: '#f472b6',
      })
      .setOrigin(0.5)
      .setDepth(11);

    scene.input.on('pointerdown', this.onPointerDown, this);
    scene.input.on('pointermove', this.onPointerMove, this);
    scene.input.on('pointerup', this.onPointerUp, this);
    scene.input.on('pointerupoutside', this.onPointerUp, this);

    // Изначально элементы скрыты: схема управления ещё не выбрана.
    this.applyEnabled(false);
  }

  get moveVectorX(): number {
    return this.moveX;
  }

  get moveVectorY(): number {
    return this.moveY;
  }

  get isFiring(): boolean {
    return this.firing;
  }

  get isAbilityDown(): boolean {
    return this.abilityPhysicalDown || this.abilityHoldFrames > 0;
  }

  /** Показать/скрыть элементы и сбросить состояние (меню, пауза, конец игры). */
  setEnabled(enabled: boolean): void {
    if (this.enabled === enabled) return;
    this.applyEnabled(enabled);
  }

  private applyEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.joystickGfx.setVisible(enabled);
    this.fireButton.setVisible(enabled);
    this.fireLabel.setVisible(enabled);
    this.abilityButton.setVisible(enabled);
    this.abilityLabel.setVisible(enabled);
    if (!enabled) this.reset();
  }

  /** Вызывается каждый кадр игры: обновляет защёлку способности и рисует джойстик. */
  update(): void {
    if (this.abilityPhysicalDown) {
      this.abilityHoldFrames = 3;
    } else if (this.abilityHoldFrames > 0) {
      this.abilityHoldFrames -= 1;
    }

    if (this.enabled) this.drawJoystick();
  }

  private reset(): void {
    this.moveX = 0;
    this.moveY = 0;
    this.firing = false;
    this.abilityPhysicalDown = false;
    this.abilityHoldFrames = 0;
    this.joystickPointerId = -1;
    this.firePointerId = -1;
    this.abilityPointerId = -1;
  }

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    if (!this.enabled) return;

    if (this.withinButton(pointer.x, pointer.y, TOUCH_FIRE_BUTTON_X, TOUCH_FIRE_BUTTON_Y, TOUCH_FIRE_BUTTON_RADIUS)) {
      this.firing = true;
      this.firePointerId = pointer.id;
      return;
    }

    if (
      this.withinButton(
        pointer.x,
        pointer.y,
        TOUCH_ABILITY_BUTTON_X,
        TOUCH_ABILITY_BUTTON_Y,
        TOUCH_ABILITY_BUTTON_RADIUS,
      )
    ) {
      this.abilityPhysicalDown = true;
      this.abilityPointerId = pointer.id;
      return;
    }

    if (pointer.x < PLAYFIELD_WIDTH * TOUCH_JOYSTICK_REGION_RATIO && this.joystickPointerId === -1) {
      this.joystickPointerId = pointer.id;
      this.joystickBaseX = pointer.x;
      this.joystickBaseY = pointer.y;
      this.joystickKnobX = pointer.x;
      this.joystickKnobY = pointer.y;
      this.updateMoveVector();
    }
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.enabled || pointer.id !== this.joystickPointerId) return;
    this.joystickKnobX = pointer.x;
    this.joystickKnobY = pointer.y;
    this.updateMoveVector();
  }

  private onPointerUp(pointer: Phaser.Input.Pointer): void {
    if (pointer.id === this.joystickPointerId) {
      this.joystickPointerId = -1;
      this.moveX = 0;
      this.moveY = 0;
    }
    if (pointer.id === this.firePointerId) {
      this.firing = false;
      this.firePointerId = -1;
    }
    if (pointer.id === this.abilityPointerId) {
      this.abilityPhysicalDown = false;
      this.abilityPointerId = -1;
    }
  }

  private withinButton(px: number, py: number, x: number, y: number, radius: number): boolean {
    return Phaser.Math.Distance.Between(px, py, x, y) <= radius + TOUCH_HIT_PADDING;
  }

  /** Вектор движения из положения ручки относительно основания (по модулю ≤ 1). */
  private updateMoveVector(): void {
    const dx = this.joystickKnobX - this.joystickBaseX;
    const dy = this.joystickKnobY - this.joystickBaseY;
    const len = Math.hypot(dx, dy);

    // Мёртвая зона, чтобы палец на месте не давал дрожание.
    if (len < 6) {
      this.moveX = 0;
      this.moveY = 0;
      return;
    }

    const magnitude = Math.min(len, TOUCH_JOYSTICK_RADIUS) / TOUCH_JOYSTICK_RADIUS;
    this.moveX = (dx / len) * magnitude;
    this.moveY = (dy / len) * magnitude;
  }

  private drawJoystick(): void {
    this.joystickGfx.clear();

    if (this.joystickPointerId === -1) {
      // Подсказка: кольцо, куда удобно поставить палец.
      this.joystickGfx.lineStyle(3, TOUCH_CONTROL_COLOR, 0.35);
      this.joystickGfx.strokeCircle(TOUCH_JOYSTICK_HINT_X, TOUCH_JOYSTICK_HINT_Y, TOUCH_JOYSTICK_RADIUS);
      this.joystickGfx.fillStyle(TOUCH_CONTROL_COLOR, 0.18);
      this.joystickGfx.fillCircle(TOUCH_JOYSTICK_HINT_X, TOUCH_JOYSTICK_HINT_Y, TOUCH_JOYSTICK_KNOB_RADIUS);
      return;
    }

    this.joystickGfx.lineStyle(3, TOUCH_CONTROL_COLOR, 0.5);
    this.joystickGfx.strokeCircle(this.joystickBaseX, this.joystickBaseY, TOUCH_JOYSTICK_RADIUS);

    const dx = this.joystickKnobX - this.joystickBaseX;
    const dy = this.joystickKnobY - this.joystickBaseY;
    const len = Math.hypot(dx, dy);
    const clamp = len > TOUCH_JOYSTICK_RADIUS ? TOUCH_JOYSTICK_RADIUS / len : 1;
    const knobX = this.joystickBaseX + dx * clamp;
    const knobY = this.joystickBaseY + dy * clamp;

    this.joystickGfx.fillStyle(TOUCH_CONTROL_COLOR, 0.75);
    this.joystickGfx.fillCircle(knobX, knobY, TOUCH_JOYSTICK_KNOB_RADIUS);
  }
}
