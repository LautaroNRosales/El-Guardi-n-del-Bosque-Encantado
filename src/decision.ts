// Decisión pura del Guardián. Sin DOM, Phaser, audio ni render.

import type { GuardianState } from './types';
import type { PerceptionResult } from './perception';

export function hasValidVisual(p: PerceptionResult): boolean {
  return p.seen === true;
}

export function hasAuditoryCue(p: PerceptionResult): boolean {
  return p.heard === true;
}

/** Visión tiene prioridad sobre sonido; sonido no confirma persecución por sí solo. */
export function hasPerception(p: PerceptionResult): boolean {
  return hasValidVisual(p) || hasAuditoryCue(p);
}

export function canReacquireChase(p: PerceptionResult): boolean {
  return hasValidVisual(p);
}

export function canConfirmChase(p: PerceptionResult): boolean {
  return hasValidVisual(p);
}

export function nextStateOnReacquire(current: GuardianState, p: PerceptionResult): GuardianState | null {
  void current;
  return canReacquireChase(p) ? 'chase' : null;
}
