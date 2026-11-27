// Memoria pura del Guardián. Sin DOM, Phaser, audio ni render.

import type { CellCoord } from './types';
import type { PerceptionResult } from './perception';

export interface GuardianMemory {
  /** Última posición conocida; sólo cambia con percepción visual válida. */
  lastKnown: CellCoord | null;
  /** Objetivo de investigación por sonido; NO es última posición visual conocida. */
  investigationTarget: CellCoord | null;
  /** Tiempo sin confirmación visual. */
  trailTimer: number;
}

export function updateMemory(
  memory: GuardianMemory,
  perception: PerceptionResult,
  playerCell: CellCoord,
  dt: number,
): GuardianMemory {
  if (perception.seen) {
    // Visión tiene prioridad sobre sonido. lastKnown sólo cambia con percepción visual válida.
    return {
      lastKnown: { ...playerCell },
      investigationTarget: null,
      trailTimer: 0,
    };
  }

  if (perception.heard) {
    return {
      ...memory,
      investigationTarget: { ...playerCell },
      trailTimer: memory.trailTimer + Math.max(0, dt),
    };
  }

  return {
    ...memory,
    trailTimer: memory.trailTimer + Math.max(0, dt),
  };
}
