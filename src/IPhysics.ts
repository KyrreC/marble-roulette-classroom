import type { StageDef } from './data/maps';
import type { MapEntityState } from './types/MapEntity.type';
import type { VectorLike } from './types/VectorLike';

export interface IPhysics {
  init(): Promise<void>;

  clear(): void;

  clearMarbles(): void;

  createStage(stage: StageDef): void;

  createMarble(id: number, x: number, y: number): void;

  shakeMarble(id: number, rescueLevel?: number): void;

  removeMarble(id: number): void;
  enterPortal(id: number): void;
  exitPortal(id: number, exit: VectorLike): boolean;

  getMarblePosition(id: number): { x: number; y: number; angle: number };

  getMarbleMotion(id: number): { x: number; y: number; angle: number; vx: number; vy: number };

  getEntities(): MapEntityState[];

  impact(id: number): void;

  applyDirectionalImpulse(region: { x: number; y: number; width: number; height: number }, impulse: VectorLike): number;

  getNudgeCount(): number;

  start(): void;

  step(deltaSeconds: number): void;
}
