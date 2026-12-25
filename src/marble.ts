import { Skills, STUCK_DELAY, Themes } from './data/constants';
import type { StageDef } from './data/maps';
import type { IPhysics } from './IPhysics';
import options from './options';
import type { ColorTheme } from './types/ColorTheme';
import type { VectorLike } from './types/VectorLike';
import { transformGuard } from './utils/transformGuard';
import { rad } from './utils/utils';
import { Vector } from './utils/Vector';

export class Marble {
  type = 'marble' as const;
  name: string = '';
  size: number = 0.5;
  color: string = 'red';
  hue: number = 0;
  impact: number = 0;
  weight: number = 1;
  skill: Skills = Skills.None;
  isActive: boolean = false;

  private _skillRate = 0.0005;
  private _coolTime = 5000;
  private _maxCoolTime = 5000;
  private _stuckTime = 0;
  private _rescueLevel = 0;
  private _bestY = Number.NEGATIVE_INFINITY;
  private lastPosition: VectorLike = { x: 0, y: 0 };
  private theme: ColorTheme = Themes.dark;
  private antiStuck?: StageDef['antiStuck'];

  private physics: IPhysics;
  private transitMs = 0;
  private static readonly travelTime = 1050;
  private flashMs = 0;
  private destination?: VectorLike;

  get portalEffect() {
    if (!this.destination || (!this.transitMs && !this.flashMs)) return undefined;
    return {
      exit: this.destination,
      progress: 1 - this.transitMs / Marble.travelTime,
      flash: this.flashMs / 350,
    };
  }

  updatePortal(portal: NonNullable<StageDef['portal']>, ms: number) {
    if (!this.isActive) return false;
    this.flashMs = Math.max(0, this.flashMs - ms);
    if (!this.destination) {
      const { entry, exits } = portal;
      if (Math.hypot(this.x - entry.x, this.y - entry.y) > entry.radius) return false;
      this.destination = exits[Math.floor(Math.random() * exits.length)];
      this.transitMs = Marble.travelTime;
      this.physics.enterPortal(this.id);
    }
    if (this.transitMs <= 0) return false;
    this.transitMs -= ms;
    if (this.transitMs <= 0) {
      if (!this.physics.exitPortal(this.id, this.destination)) {
        this.transitMs = ms;
        return true;
      }
      this.transitMs = 0;
      this.flashMs = 350;
      this._bestY = this.destination.y;
      this._stuckTime = 0;
      this._rescueLevel = 0;
    }
    return true;
  }

  id: number;

  get position() {
    return this.physics.getMarblePosition(this.id) || { x: 0, y: 0, angle: 0 };
  }

  get x() {
    return this.position.x;
  }

  set x(v: number) {
    this.position.x = v;
  }

  get y() {
    return this.position.y;
  }

  set y(v: number) {
    this.position.y = v;
  }

  get angle() {
    return this.position.angle;
  }

  constructor(
    physics: IPhysics,
    order: number,
    max: number,
    name?: string,
    weight: number = 1,
    antiStuck?: StageDef['antiStuck']
  ) {
    this.name = name || `M${order}`;
    this.weight = weight;
    this.physics = physics;
    this.antiStuck = antiStuck;

    this._maxCoolTime = 1000 + (1 - this.weight) * 4000;
    this._coolTime = this._maxCoolTime * Math.random();
    this._skillRate = 0.2 * this.weight;

    const maxLine = Math.ceil(max / 10);
    const line = Math.floor(order / 10);
    const lineDelta = -Math.max(0, Math.ceil(maxLine - 5));
    this.hue = (360 / max) * order;
    this.color = `hsl(${this.hue} 100% 70%)`;
    this.id = order;

    physics.createMarble(order, 10.25 + (order % 10) * 0.6, maxLine - line + lineDelta);
  }

  update(deltaTime: number) {
    const position = this.position;
    const madeProgress = this.antiStuck
      ? position.y > this._bestY + 0.12
      : Vector.lenSq(Vector.sub(this.lastPosition, position)) >= 0.00001;

    if (madeProgress) {
      this._bestY = Math.max(this._bestY, position.y);
      this._stuckTime = 0;
      this._rescueLevel = 0;
    } else if (this.isActive) {
      this._stuckTime += deltaTime;
      if (this._stuckTime > (this.antiStuck?.delayMs ?? STUCK_DELAY)) {
        this.physics.shakeMarble(this.id, this._rescueLevel);
        this._rescueLevel = Math.min(4, this._rescueLevel + 1);
        this._stuckTime = 0;
      }
    } else {
      this._stuckTime = 0;
      this._rescueLevel = 0;
    }
    this.lastPosition = { x: position.x, y: position.y };

    this.skill = Skills.None;
    if (this.impact) {
      this.impact = Math.max(0, this.impact - deltaTime);
    }
    if (!this.isActive) return;
    if (options.useSkills) {
      this._updateSkillInformation(deltaTime);
    }
  }

  private _updateSkillInformation(deltaTime: number) {
    if (this._coolTime > 0) {
      this._coolTime -= deltaTime;
    }

    if (this._coolTime <= 0) {
      this.skill = Math.random() < this._skillRate ? Skills.Impact : Skills.None;
      this._coolTime = this._maxCoolTime;
    }
  }

  render(
    ctx: CanvasRenderingContext2D,
    zoom: number,
    outline: boolean,
    isMinimap: boolean = false,
    skin: CanvasImageSource | undefined,
    viewPort: { x: number; y: number; w: number; h: number; zoom: number },
    theme: ColorTheme
  ) {
    if (this.transitMs > 0) return;
    this.theme = theme;
    const viewPortHw = viewPort.w / viewPort.zoom / 2;
    const viewPortHh = viewPort.h / viewPort.zoom / 2;
    const viewPortLeft = viewPort.x - viewPortHw;
    const viewPortRight = viewPort.x + viewPortHw;
    const viewPortTop = viewPort.y - viewPortHh - this.size / 2;
    const viewPortBottom = viewPort.y + viewPortHh;
    if (
      !isMinimap &&
      (this.x < viewPortLeft || this.x > viewPortRight || this.y < viewPortTop || this.y > viewPortBottom)
    ) {
      return;
    }
    const transform = ctx.getTransform();
    if (isMinimap) {
      this._renderMinimap(ctx);
    } else {
      this._renderNormal(ctx, zoom, outline, skin);
    }
    ctx.setTransform(transform);
  }

  private _renderMinimap(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = this.color;
    this._drawMarbleBody(ctx, true);
  }

  private _drawMarbleBody(ctx: CanvasRenderingContext2D, isMinimap: boolean) {
    ctx.beginPath();
    ctx.arc(this.x, this.y, isMinimap ? this.size : this.size / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  private _renderNormal(ctx: CanvasRenderingContext2D, zoom: number, outline: boolean, skin?: CanvasImageSource) {
    const hs = this.size / 2;

    ctx.fillStyle = `hsl(${this.hue} 100% ${this.theme.marbleLightness + 25 * Math.min(1, this.impact / 500)}%`;

    // ctx.shadowColor = this.color;
    // ctx.shadowBlur = zoom / 2;
    if (skin) {
      transformGuard(ctx, () => {
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.drawImage(skin, -hs, -hs, hs * 2, hs * 2);
      });
    } else {
      this._drawMarbleBody(ctx, false);
    }

    ctx.shadowColor = '';
    ctx.shadowBlur = 0;
    this._drawName(ctx, zoom);

    if (outline) {
      this._drawOutline(ctx, 2 / zoom);
    }

    if (options.useSkills) {
      this._renderCoolTime(ctx, zoom);
    }
  }

  private _drawName(ctx: CanvasRenderingContext2D, zoom: number) {
    transformGuard(ctx, () => {
      const graphemes = Array.from(this.name);
      const displayName = graphemes.length > 8 ? `${graphemes.slice(0, 7).join('')}…` : this.name;
      const fontSize = Math.max(9, 12 - Math.max(0, graphemes.length - 4) * 0.65);
      ctx.font = `${fontSize}pt sans-serif`;
      ctx.strokeStyle = 'black';
      ctx.lineWidth = 2;
      ctx.fillStyle = this.color;
      ctx.shadowBlur = 0;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // Stagger adjacent labels so classroom-sized names remain legible at the starting line.
      ctx.translate(this.x, this.y + (this.id % 2 === 0 ? 0.34 : -0.34));
      ctx.scale(1 / zoom, 1 / zoom);
      ctx.strokeText(displayName, 0, 0);
      ctx.fillText(displayName, 0, 0);
    });
  }

  private _drawOutline(ctx: CanvasRenderingContext2D, lineWidth: number) {
    ctx.beginPath();
    ctx.strokeStyle = this.theme.marbleWinningBorder;
    ctx.lineWidth = lineWidth;
    ctx.arc(this.x, this.y, this.size / 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  private _renderCoolTime(ctx: CanvasRenderingContext2D, zoom: number) {
    ctx.strokeStyle = this.theme.coolTimeIndicator;
    ctx.lineWidth = 1 / zoom;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size / 2 + 2 / zoom, rad(270), rad(270 + (360 * this._coolTime) / this._maxCoolTime));
    ctx.stroke();
  }
}
