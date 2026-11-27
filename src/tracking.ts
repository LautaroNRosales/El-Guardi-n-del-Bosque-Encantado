// Seguimiento de ruta puro. Sin DOM, Phaser, audio ni render.

import type { CellCoord } from './types';

export interface TrackedPath {
  activePath: CellCoord[];
  pathIndex: number;
  pathGoalKey: string | null;
}

export function cellKey(c: CellCoord): string {
  return `${c.x},${c.y}`;
}

export function setPath(path: CellCoord[], current: CellCoord): TrackedPath {
  return {
    activePath: path.map((c) => ({ ...c })),
    pathIndex: path.length > 0 && path[0].x === current.x && path[0].y === current.y ? 1 : 0,
    pathGoalKey: null,
  };
}

export function remainingPath(activePath: CellCoord[], pathIndex: number): CellCoord[] {
  return activePath.slice(pathIndex).map((c) => ({ ...c }));
}
