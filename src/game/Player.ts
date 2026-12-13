import Phaser from 'phaser';
import {
  PLAYER_SPEED,
  PLAYER_WIDTH,
  PLAYER_HEIGHT,
  PLAYER_COLOR,
  PLAYER_EDGE_COLOR,
  PLAYER_HITBOX_SIZE,
  PLAYFIELD_WIDTH,
} from './constants';
import { ControlScheme } from './types';

/** Игрок: модель-треугольник, движение и видимый хитбокс. */
export class Player {
  readonly sprite: Phaser.GameObjects.Triangle;
  readonly hitboxMarker: Phaser.GameObjects.Arc;
  readonly hitboxSize = PLAYER_HITBOX_SIZE;

  private scene: Phaser.Scene;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd: Record<'up' | 'down' | 'left' | 'right', Phaser.Input.Keyboard.Key>;
  private controlScheme: ControlScheme = 'keyboard';
  private touchMoveX = 0;
  private touchMoveY = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene;
    if (!scene.input.keyboard) {
      throw new Error('Keyboard input is unavailable.');
    }
    this.cursors = scene.input.keyboard.createCursorKeys();
    this.wasd = scene.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    }) as Record<'up' | 'down' | 'left' | 'right', Phaser.Input.Keyboard.Key>;

    const halfW = PLAYER_WIDTH / 2;
    const halfH = PLAYER_HEIGHT / 2;

    this.sprite = scene.add
      .triangle(x, y, -halfW + 20, halfH, halfW + 20, halfH, 20, -halfH, PLAYER_COLOR)
      .setStrokeStyle(2, PLAYER_EDGE_COLOR)
      .setOrigin(0.5, 0.5);

    // Видимый хитбокс: точка в геометрическом центре корабля.
    // Центроид треугольника смещён вниз на высоту/6 — поднимаем маркер.
    this.hitboxMarker = scene.add
      .circle(x, y - PLAYER_HEIGHT / 6, 4, 0xffffff, 0.9)
      .setStrokeStyle(1, 0x000000, 0.8);
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
  }

  get alpha(): number {
    return this.sprite.alpha;
  }

  /** Переключить схему управления (выбирается до старта игры). */
  setControlScheme(scheme: ControlScheme): void {
    this.controlScheme = scheme;
  }

  /** Вектор движения из сенсорного джойстика (по модулю ≤ 1). */
  setTouchMove(x: number, y: number): void {
    this.touchMoveX = x;
    this.touchMoveY = y;
  }

  update(seconds: number): void {
    this.move(seconds);
    this.keepOnScreen();
    this.hitboxMarker.setPosition(this.x, this.y - PLAYER_HEIGHT / 6);
  }

  setPosition(x: number, y: number): void {
    this.sprite.setPosition(x, y);
  }

  setVisible(visible: boolean): void {
    this.sprite.setVisible(visible);
    this.hitboxMarker.setVisible(visible);
  }

  setAlpha(alpha: number): void {
    this.sprite.setAlpha(alpha);
  }

  private move(seconds: number): void {
    // Сенсорный джойстик уже даёт нормированный вектор — двигаем аналогово.
    if (this.controlScheme === 'touch') {
      if (this.touchMoveX === 0 && this.touchMoveY === 0) return;
      this.sprite.x += this.touchMoveX * PLAYER_SPEED * seconds;
      this.sprite.y += this.touchMoveY * PLAYER_SPEED * seconds;
      return;
    }

    let dx = 0;
    let dy = 0;

    const keys = this.controlScheme === 'mouse' ? this.wasd : this.cursors;
    if (keys.left.isDown) dx -= 1;
    if (keys.right.isDown) dx += 1;
    if (keys.up.isDown) dy -= 1;
    if (keys.down.isDown) dy += 1;

    if (dx === 0 && dy === 0) return;

    const length = Math.hypot(dx, dy);
    this.sprite.x += (dx / length) * PLAYER_SPEED * seconds;
    this.sprite.y += (dy / length) * PLAYER_SPEED * seconds;
  }

  private keepOnScreen(): void {
    const halfW = PLAYER_WIDTH / 2;
    const halfH = PLAYER_HEIGHT / 2;
    this.sprite.x = Phaser.Math.Clamp(this.sprite.x, halfW, PLAYFIELD_WIDTH - halfW);
    this.sprite.y = Phaser.Math.Clamp(this.sprite.y, halfH, this.scene.scale.height - halfH);
  }
}
