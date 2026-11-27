// Locomoción pura. Sin DOM, Phaser, audio ni render.

import type { CellCoord, Pos } from './types';

export interface LocomotionResult {
  pos: Pos;
  facing: number;
  arrived: boolean;
  pathIndexDelta: number;
}

export function moveToward(
  pos: Pos,
  target: CellCoord,
  dt: number,
  speed: number,
  arrivalDistance = 0.08,
): LocomotionResult {
  const tx = target.x + 0.5;
  const ty = target.y + 0.5;
  const dx = tx - pos.x;
  const dy = ty - pos.y;
  const dist = Math.hypot(dx, dy);
  if (dist < arrivalDistance) {
    return { pos: { ...pos }, facing: Math.atan2(dy, dx) || 0, arrived: true, pathIndexDelta: 1 };
  }
  const step = Math.min(Math.max(0, speed) * Math.max(0, dt), dist);
  return {
    pos: { x: pos.x + (dx / dist) * step, y: pos.y + (dy / dist) * step },
    facing: Math.atan2(dy, dx),
    arrived: false,
    pathIndexDelta: 0,
  };
}
