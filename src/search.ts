// Búsqueda pura. Sin DOM, Phaser, audio ni render.

import type { Grid } from './grid';
import { astar, bfs, bfsArea } from './pathfinding';
import type { CellCoord, SearchAlgorithm } from './types';

export interface PathSearchResult {
  path: CellCoord[] | null;
  visited: number;
}

export function findPath(
  grid: Grid,
  start: CellCoord,
  goal: CellCoord,
  algorithm: SearchAlgorithm,
): PathSearchResult {
  const res = algorithm === 'astar' ? astar(grid, start, goal) : bfs(grid, start, goal);
  return { path: res?.path ?? null, visited: res?.visited ?? 0 };
}

export function searchCells(grid: Grid, center: CellCoord, radius: number): CellCoord[] {
  return bfsArea(grid, center, radius).filter((c) => !(c.x === center.x && c.y === center.y));
}

export function isWalkableCell(grid: Grid, cell: CellCoord | null | undefined): cell is CellCoord {
  return !!cell && grid.isWalkable(cell.x, cell.y);
}
