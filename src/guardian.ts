// El Guardián del Bosque Encantado: FSM de 5 estados + navegación seleccionable.
//
// Patrulla → Alerta → Persecución → Búsqueda → Vuelta a Patrulla
//   - Percepción: cono de visión 90° (8/5/2 celdas según postura) + oído (correr 6 / caminar 1).
//   - Pérdida de rastro: 3 s sin confirmación → Búsqueda.
//   - Alerta: 4 s sin confirmar → Vuelta a Patrulla.
//   - Búsqueda: barrido BFS por anillos, 10 s, radio 5 alrededor del último punto conocido.
//   - Camino inexistente: se detiene en celda válida y vuelve a patrulla. Nunca atraviesa obstáculos.

import {
  ALERT_CONFIRM_SECONDS,
  CAPTURE_DISTANCE,
  GUARDIAN_CHASE_SPEED,
  GUARDIAN_PATROL_SPEED,
  GUARDIAN_RETURN_SPEED,
  GUARDIAN_SEARCH_SPEED,
  PATH_NULL_WAIT_SECONDS,
  REPATH_SECONDS,
  SEARCH_RADIUS,
  SEARCH_SECONDS,
  SEARCH_STEP_SECONDS,
  TRAIL_LOST_SECONDS,
} from './config';
import { Grid } from './grid';
import { normalizeAngle, perceive, type PerceptionResult } from './perception';
import { edgePath } from './waypoints';
import { updateMemory } from './memory';
import { canConfirmChase, canReacquireChase, hasPerception, hasValidVisual } from './decision';
import type { Perceivable } from './perception';
import { findPath, isWalkableCell, searchCells as findSearchCells } from './search';
import { moveToward } from './locomotion';
import { setPath as trackingSetPath } from './tracking';
import type {
  CellCoord,
  GuardianState,
  GuardianTransitionEvent,
  GuardianTransitionSink,
  NavigationMode,
  Pos,
  SearchAlgorithm,
  WaypointGraph,
} from './types';

export const STATE_LABEL: Record<GuardianState, string> = {
  patrol: 'Calmo',
  alert: '¡Alerta!',
  chase: '¡PERSECUCIÓN!',
  search: 'Buscando…',
  return: 'Volviendo…',
};

const cellKey = (c: CellCoord) => `${c.x},${c.y}`;

export class Guardian {
  pos: Pos;
  facing: number;
  state: GuardianState = 'patrol';
  /** TRUE cuando toca al jugador (el juego decide la derrota). */
  caughtPlayer = false;
  lastKnown: CellCoord | null = null;
  /** Objetivo de investigación por sonido; NO es última posición visual conocida. */
  investigationTarget: CellCoord | null = null;
  /** Telemetría observable de transiciones; no incluye datos privados. */
  transitions: GuardianTransitionEvent[] = [];
  onTransition: GuardianTransitionSink | null = null;
  /** Estadísticas del último cálculo de ruta (para F2 / explicar A* vs BFS). */
  lastExpanded = 0;
  lastPathLength = 0;
  /** Nodo de la red al que se dirige ahora (depuración F2). */
  targetNodeIndex = 0;

  private grid: Grid;
  private graph: WaypointGraph;

  private activePath: CellCoord[] = [];
  private pathIndex = 0;
  private pathGoalKey: string | null = null;
  private repathTimer = 0;
  private trailTimer = TRAIL_LOST_SECONDS;
  private pathNullTimer = 0;

  private alertTimer = 0;
  private alertSource: Pos | null = null;
  private alertIsDisturbance = false;

  private searchTimer = 0;
  private searchCells: CellCoord[] = [];
  private searchIndex = 0;
  private searchStepTimer = 0;

  private patrolNodeIndex = 0;
  private disturbanceQueue: CellCoord[] = [];
  private elapsedMs = 0;
  private currentSearchAlgorithm: SearchAlgorithm = 'astar';
  private currentNavigationMode: NavigationMode = 'waypoints';

  constructor(grid: Grid, graph: WaypointGraph) {
    this.grid = grid;
    this.graph = graph;
    const patrol = Array.isArray(graph.patrol) ? graph.patrol : [];
    const firstNode =
      graph.nodes[patrol[0]] ??
      graph.nodes[0] ??
      { x: Math.floor(grid.w / 2), y: Math.floor(grid.h / 2) };
    this.pos = { x: firstNode.x + 0.5, y: firstNode.y + 0.5 };
    const nextIndex = patrol.length > 0 ? patrol[1 % patrol.length] : undefined;
    const nextNode = nextIndex !== undefined ? graph.nodes[nextIndex] : undefined;
    this.facing = nextNode
      ? Math.atan2(nextNode.y - firstNode.y, nextNode.x - firstNode.x)
      : 0;
    this.targetNodeIndex = nextIndex ?? patrol[0] ?? 0;
  }

  /** Consulta el camino activo restante (para el overlay F2). */
  debugPath(): CellCoord[] {
    return this.activePath.slice(this.pathIndex);
  }

  /** Perturbación del entorno (p. ej., un altar recién activado). */
  notifyDisturbance(cell: CellCoord): void {
    this.disturbanceQueue.push({ ...cell });
    if (this.disturbanceQueue.length > 3) this.disturbanceQueue.shift();
  }

  // -------------------------------------------------------------- update

  update(
    dt: number,
    player: Perceivable,
    searchAlgorithm: SearchAlgorithm,
    navigationMode: NavigationMode,
  ): void {
    this.elapsedMs += Math.max(0, dt) * 1000;
    this.currentSearchAlgorithm = searchAlgorithm;
    this.currentNavigationMode = navigationMode;
    const perception = perceive(
      this.pos,
      this.facing,
      {
        pos: player.pos,
        crouching: player.crouching,
        hidden: player.hidden,
        noiseLevel: player.noiseLevel,
      },
      this.grid,
    );

    const playerCell = { x: Math.floor(player.pos.x), y: Math.floor(player.pos.y) };
    const memory = updateMemory(
      { lastKnown: this.lastKnown, investigationTarget: this.investigationTarget, trailTimer: this.trailTimer },
      perception,
      playerCell,
      dt,
    );
    this.lastKnown = memory.lastKnown;
    this.investigationTarget = memory.investigationTarget;
    this.trailTimer = memory.trailTimer;

    switch (this.state) {
      case 'patrol':
        this.updatePatrol(dt, perception, searchAlgorithm, navigationMode);
        break;
      case 'alert':
        this.updateAlert(dt, perception, searchAlgorithm);
        break;
      case 'chase':
        this.updateChase(dt, perception, searchAlgorithm);
        break;
      case 'search':
        this.updateSearch(dt, perception, searchAlgorithm);
        break;
      case 'return':
        this.updateReturn(dt, perception, searchAlgorithm);
        break;
    }

    // Captura: contacto directo. Escondido en un arbusto = intocable:
    // el guardián no vio al jugador y el contacto no lo delata.
    const dx = player.pos.x - this.pos.x;
    const dy = player.pos.y - this.pos.y;
    if (!player.hidden && Math.hypot(dx, dy) <= CAPTURE_DISTANCE) {
      this.caughtPlayer = true;
    }
  }

  // ------------------------------------------------------------ estados

  private updatePatrol(
    dt: number,
    p: PerceptionResult,
    searchAlgorithm: SearchAlgorithm,
    navigationMode: NavigationMode,
  ): void {
    if (hasPerception(p)) {
      const visual = hasValidVisual(p);
      const source = visual
        ? this.lastKnown!
        : this.investigationTarget!;
      this.startAlert(source, false, !visual, visual ? 'visual_perception' : 'auditory_perception');
      return;
    }
    const disturbance = this.disturbanceQueue.shift();
    if (disturbance) {
      this.startAlert(disturbance, true, true, 'disturbance');
      return;
    }
    if (navigationMode === 'waypoints') {
      this.patrolWaypoints(dt);
    } else {
      this.patrolGrid(dt, searchAlgorithm);
    }
  }

  private updateAlert(
    dt: number,
    p: PerceptionResult,
    searchAlgorithm: SearchAlgorithm,
  ): void {
    this.alertTimer += dt;

    // Girar el cono hacia la fuente.
    if (this.alertSource) {
      const targetAngle = Math.atan2(
        this.alertSource.y - this.pos.y,
        this.alertSource.x - this.pos.x,
      );
      this.facing = rotateToward(this.facing, targetAngle, 4.2 * dt);
    }

    // Confirmación visual válida → persecución. Sonido no confirma chase por sí solo.
    if (canConfirmChase(p)) {
      this.setState('chase', 'alert_confirm_visual', 'p.seen', 'confirmación visual válida', { hito: 'H4.3' });
      this.repathTimer = 0;
      this.pathNullTimer = 0;
      this.pathGoalKey = null;
      this.activePath = [];
      return;
    }

    // Si la fuente era una perturbación, el guardián AVANZA a investigar.
    if (this.alertIsDisturbance && this.alertSource) {
      const dist = Math.hypot(
        this.alertSource.x - this.pos.x,
        this.alertSource.y - this.pos.y,
      );
      if (dist > 1.0) {
        if (this.activePath.length === 0) {
          const cell = this.nearestWalkableTo(
            Math.floor(this.alertSource.x),
            Math.floor(this.alertSource.y),
          );
          const path = this.computePath(searchAlgorithm, cell);
          if (path) this.setPath(path);
        }
        this.followPath(dt, GUARDIAN_PATROL_SPEED);
      }
    }

    // Sin confirmación en 4 s → Vuelta a Patrulla.
    if (this.alertTimer >= ALERT_CONFIRM_SECONDS) {
      this.setState('return', 'alert_timeout', `alertTimer >= ${ALERT_CONFIRM_SECONDS}`, 'sin confirmación en 4 s');
      this.activePath = [];
      this.pathGoalKey = null;
    }
  }

  private updateChase(
    dt: number,
    p: PerceptionResult,
    searchAlgorithm: SearchAlgorithm,
  ): void {
    void p;
    const goal = this.lastKnown;
    if (!goal) {
      this.setState('search', 'last_known_missing', '!lastKnown', 'no hay última posición conocida');
      this.initSearch();
      return;
    }

    this.repathTimer -= dt;
    const goalKey = cellKey(goal);
    if (this.repathTimer <= 0 || this.pathGoalKey !== goalKey) {
      const path = this.computePath(searchAlgorithm, goal);
      if (path && path.length > 0) {
        this.setPath(path);
        this.pathGoalKey = goalKey;
        this.pathNullTimer = 0;
      } else {
        this.pathNullTimer += REPATH_SECONDS; // penalizar el intento fallido
      }
      this.repathTimer = REPATH_SECONDS;
    }

    if (this.activePath.length > 0) {
      this.followPath(dt, GUARDIAN_CHASE_SPEED);
    } else {
      this.pathNullTimer += dt;
    }

    if (this.pathNullTimer >= PATH_NULL_WAIT_SECONDS) {
      this.setState('return', 'path_null_timeout', `pathNullTimer >= ${PATH_NULL_WAIT_SECONDS}`, 'destino inaccesible / sin camino', { inaccessible: true, goal });
      this.activePath = [];
      this.pathGoalKey = null;
      return;
    }

    const atGoal =
      Math.hypot(goal.x + 0.5 - this.pos.x, goal.y + 0.5 - this.pos.y) < 0.35;
    const lostForAWhile = this.trailTimer > 0.6;
    if ((atGoal && lostForAWhile) || this.trailTimer >= TRAIL_LOST_SECONDS) {
      this.setState('search', 'visual_perception_lost', `(atGoal && lostForAWhile) || trailTimer >= ${TRAIL_LOST_SECONDS}`, 'visión perdida / rastro vencido', { goal });
      this.initSearch();
    }
  }

  private updateSearch(
    dt: number,
    p: PerceptionResult,
    searchAlgorithm: SearchAlgorithm,
  ): void {
    if (canReacquireChase(p)) {
      this.setState('chase', 'search_reacquire_visual', 'p.seen', 're-percepción visual durante búsqueda', { hito: 'H4.3' });
      this.repathTimer = 0;
      this.pathGoalKey = null;
      this.activePath = [];
      return;
    }

    // Sonido durante búsqueda re-cue para investigar; no pisa lastKnown.
    if (p.heard) {
      const source = this.investigationTarget ?? {
        x: Math.floor(this.pos.x),
        y: Math.floor(this.pos.y),
      };
      this.setState('alert', 'search_auditory_perception', 'p.heard', 'sonido durante búsqueda', { hito: 'H4.2', source, investigationTarget: source });
      this.alertTimer = 0;
      this.alertSource = { x: source.x + 0.5, y: source.y + 0.5 };
      this.alertIsDisturbance = true;
      this.activePath = [];
      this.pathGoalKey = null;
      return;
    }

    this.searchTimer -= dt;
    this.searchStepTimer += dt;
    if (this.searchTimer <= 0 || this.searchCells.length === 0) {
      this.setState('return', 'search_time_expired_or_empty', `searchTimer <= 0 || searchCells.length === 0`, 'búsqueda limitada agotada / sin celdas', { inaccessible: this.searchCells.length === 0 });
      this.activePath = [];
      this.pathGoalKey = null;
      return;
    }

    if (this.searchIndex >= this.searchCells.length) {
      this.searchIndex = 0; // sigue quedandole tiempo: re-barre
    }
    if (this.activePath.length === 0 && this.searchStepTimer >= SEARCH_STEP_SECONDS) {
      // Saltar celdas inalcanzables.
      let attempts = 0;
      let placed = false;
      while (attempts < 12 && !placed) {
        const path = this.computePath(searchAlgorithm, this.searchCells[this.searchIndex]);
        if (path && path.length > 0) {
          this.setPath(path);
          placed = true;
        } else {
          this.searchIndex = (this.searchIndex + 1) % this.searchCells.length;
          attempts++;
        }
      }
      this.searchStepTimer = 0;
      if (!placed) {
        this.setState('return', 'search_cells_unreachable', 'no reachable searchCells', 'todas las celdas de búsqueda inaccesibles', { inaccessible: true });
        return;
      }
    }

    const arrived = this.followPath(dt, GUARDIAN_SEARCH_SPEED);
    if (arrived) {
      this.searchIndex++;
      this.activePath = [];
      this.searchStepTimer = 0;
    }
  }

  private updateReturn(
    dt: number,
    p: PerceptionResult,
    searchAlgorithm: SearchAlgorithm,
  ): void {
    if (canReacquireChase(p)) {
      this.setState('chase', 'return_reacquire_visual', 'p.seen', 're-percepción visual durante retorno', { hito: 'H4.3' });
      this.repathTimer = 0;
      this.pathGoalKey = null;
      this.activePath = [];
      return;
    }
    const target = this.nearestPatrolNode();
    const goal = target !== null ? this.graph.nodes[target] ?? null : null;
    if (this.activePath.length === 0) {
      const path = target !== null ? this.computePath(searchAlgorithm, goal) : null;
      if (!path) {
        // Destino inaccesible: no atravesar; esperar PATH_NULL_WAIT_SECONDS; no bloquearse.
        this.pathNullTimer += dt;
        const inaccessibleEvent = target === null ? 'return_target_inaccessible' : 'return_path_null';
        this.emitTransition('return', 'return', inaccessibleEvent, 'target valid && path exists', 'punto de patrulla inaccesible / sin camino', { hito: 'H4.5', inaccessible: true, goal, pathValid: false });
        if (this.pathNullTimer >= PATH_NULL_WAIT_SECONDS) {
          this.setState('patrol', 'return_path_null_timeout', `pathNullTimer >= ${PATH_NULL_WAIT_SECONDS}`, 'sin camino a patrulla; quedarse en celda válida', { hito: 'H4.5', inaccessible: true, goal });
        }
        return;
      }
      this.setPath(path);
    }
    const arrived = this.followPath(dt, GUARDIAN_RETURN_SPEED);
    if (arrived) {
      const patrol = this.graph.patrol ?? [];
      this.patrolNodeIndex = target !== null ? patrol.indexOf(target) : 0;
      if (this.patrolNodeIndex < 0) this.patrolNodeIndex = 0;
      this.pathNullTimer = 0;
      this.setState('patrol', 'return_node_reached', 'arrived', 'punto de patrulla alcanzado', { hito: 'H4.5', patrolNodeIndex: this.patrolNodeIndex, targetNodeIndex: target ?? 0 });
      this.activePath = [];
    }
  }

  // ------------------------------------------------------------ patrulla

  private patrolWaypoints(dt: number): void {
    const patrol = this.graph.patrol ?? [];
    if (patrol.length === 0) {
      this.emitPatrolTelemetry('patrol_no_valid_node', 'patrol.length === 0', 'sin puntos de patrulla', { inaccessible: true });
      return;
    }

    this.patrolNodeIndex = ((this.patrolNodeIndex % patrol.length) + patrol.length) % patrol.length;
    const from = patrol[this.patrolNodeIndex];
    const to = patrol[(this.patrolNodeIndex + 1) % patrol.length];

    if (!this.isValidPatrolNode(from) || !this.isValidPatrolNode(to)) {
      this.emitPatrolTelemetry('patrol_target_inaccessible', 'isValidPatrolNode(from) && isValidPatrolNode(to)', 'nodo de patrulla no transitable', { inaccessible: true, targetNodeIndex: to, goal: this.graph.nodes[to] ?? null });
      return;
    }

    this.targetNodeIndex = to;
    if (this.activePath.length === 0) {
      const path = edgePath(this.graph, from, to);
      if (path.length === 0) {
        const next = (this.patrolNodeIndex + 1) % patrol.length;
        this.emitPatrolTelemetry('patrol_edge_missing', 'edgePath(...).length > 0', 'enlace vacío / destino inaccesible', { inaccessible: true, targetNodeIndex: to, goal: this.graph.nodes[to] ?? null, recalculated: false });
        this.patrolNodeIndex = next;
        return;
      }
      this.setPath(path);
      this.emitPatrolTelemetry('patrol_edge_selected', 'edgePath(...).length > 0', 'enlace válido', { inaccessible: false, targetNodeIndex: to, goal: this.graph.nodes[to] ?? null, pathValid: true, pathLength: path.length, conserved: false });
    }

    const arrived = this.followPath(dt, GUARDIAN_PATROL_SPEED);
    if (arrived) {
      this.patrolNodeIndex = (this.patrolNodeIndex + 1) % patrol.length;
      this.activePath = [];
      this.emitPatrolTelemetry('patrol_node_reached', 'arrived', 'punto de patrulla alcanzado', { patrolNodeIndex: this.patrolNodeIndex, targetNodeIndex: to });
      if (this.patrolNodeIndex === 0) {
        this.emitPatrolTelemetry('patrol_cycle_completed', 'patrolNodeIndex === 0', 'ciclo completado', { patrolNodeIndex: this.patrolNodeIndex });
      }
    }
  }

  private patrolGrid(dt: number, searchAlgorithm: SearchAlgorithm): void {
    const patrol = this.graph.patrol ?? [];
    if (patrol.length === 0) {
      this.emitPatrolTelemetry('patrol_no_valid_node', 'patrol.length === 0', 'sin puntos de patrulla', { inaccessible: true });
      return;
    }

    this.repathTimer -= dt;
    this.patrolNodeIndex = ((this.patrolNodeIndex % patrol.length) + patrol.length) % patrol.length;
    const to = patrol[(this.patrolNodeIndex + 1) % patrol.length];

    if (!this.isValidPatrolNode(to)) {
      this.emitPatrolTelemetry('patrol_target_inaccessible', 'isValidPatrolNode(to)', 'objetivo no transitable', { inaccessible: true, targetNodeIndex: to, goal: this.graph.nodes[to] ?? null });
      this.patrolNodeIndex = (this.patrolNodeIndex + 1) % patrol.length;
      this.activePath = [];
      return;
    }

    this.targetNodeIndex = to;
    const goal = this.graph.nodes[to];

    if (this.activePath.length === 0 || this.repathTimer <= 0) {
      const path = this.computePath(searchAlgorithm, goal);
      if (path) {
        this.setPath(path);
        this.repathTimer = 1.2;
        this.emitPatrolTelemetry('patrol_route_recalculated', 'computePath(...)', 'ruta válida', { inaccessible: false, targetNodeIndex: to, goal, pathValid: true, pathLength: path.length, recalculated: true, conserved: false });
      } else {
        // Objetivo inalcanzable: no atravesar; saltarlo con telemetría.
        this.emitPatrolTelemetry('patrol_target_inaccessible', 'computePath(...) !== null', 'objetivo inalcanzable', { inaccessible: true, targetNodeIndex: to, goal, pathValid: false });
        this.patrolNodeIndex = (this.patrolNodeIndex + 1) % patrol.length;
        this.activePath = [];
        return;
      }
    }
    const arrived = this.followPath(dt, GUARDIAN_PATROL_SPEED);
    if (arrived) {
      this.patrolNodeIndex = (this.patrolNodeIndex + 1) % patrol.length;
      this.activePath = [];
      this.repathTimer = 0;
      this.emitPatrolTelemetry('patrol_node_reached', 'arrived', 'punto de patrulla alcanzado', { patrolNodeIndex: this.patrolNodeIndex, targetNodeIndex: to });
      if (this.patrolNodeIndex === 0) {
        this.emitPatrolTelemetry('patrol_cycle_completed', 'patrolNodeIndex === 0', 'ciclo completado', { patrolNodeIndex: this.patrolNodeIndex });
      }
    }
  }

  // ------------------------------------------------------------ helpers

  private startAlert(
    source: CellCoord,
    isDisturbance: boolean,
    investigate = isDisturbance,
    event = isDisturbance ? 'disturbance' : 'perception',
  ): void {
    this.setState('alert', event, isDisturbance ? 'disturbanceQueue' : 'p.seen || p.heard', 'alerta / investigación', {
      hito: 'H4.2',
      source,
      investigationTarget: source,
    });
    this.alertTimer = 0;
    this.alertSource = { x: source.x + 0.5, y: source.y + 0.5 };
    this.alertIsDisturbance = investigate;
    this.activePath = [];
    this.pathGoalKey = null;
  }

  private initSearch(): void {
    this.searchTimer = SEARCH_SECONDS;
    const center = this.lastKnown ?? {
      x: Math.floor(this.pos.x),
      y: Math.floor(this.pos.y),
    };
    this.searchCells = findSearchCells(this.grid, center, SEARCH_RADIUS);
    this.searchIndex = 0;
    this.searchStepTimer = 0;
    this.activePath = [];
    this.pathGoalKey = null;
  }

  /** Celda transitable más cercana a (cx, cy) por BFS en anillo. */
  private nearestWalkableTo(cx: number, cy: number): CellCoord {
    if (this.grid.isWalkable(cx, cy)) return { x: cx, y: cy };
    const seen = new Set<number>([cy * this.grid.w + cx]);
    const queue: CellCoord[] = [{ x: cx, y: cy }];
    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
      for (const [dx, dy] of dirs) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        if (!this.grid.inBounds(nx, ny)) continue;
        const k = ny * this.grid.w + nx;
        if (seen.has(k)) continue;
        seen.add(k);
        if (this.grid.isWalkable(nx, ny)) return { x: nx, y: ny };
        queue.push({ x: nx, y: ny });
      }
    }
    return { x: cx, y: cy }; // sin salida (no debería ocurrir)
  }

  private nearestPatrolNode(): number | null {
    const patrol = this.graph.patrol ?? [];
    let best: number | null = null;
    let bestD = Infinity;
    for (const idx of patrol) {
      if (!this.isValidPatrolNode(idx)) continue;
      const n = this.graph.nodes[idx];
      const d = Math.hypot(n.x + 0.5 - this.pos.x, n.y + 0.5 - this.pos.y);
      if (d < bestD) {
        bestD = d;
        best = idx;
      }
    }
    return best;
  }

  private setState(
    to: GuardianState,
    event: string,
    guard: string,
    reason: string,
    extra: Partial<GuardianTransitionEvent> = {},
  ): void {
    const from = this.state;
    this.state = to;
    if (to === 'return') this.pathNullTimer = 0;
    this.emitTransition(from, to, event, guard, reason, extra);
  }

  private emitPatrolTelemetry(
    event: string,
    guard: string,
    reason: string,
    extra: Partial<GuardianTransitionEvent> = {},
  ): void {
    this.emitTransition(this.state, this.state, event, guard, reason, { hito: 'H4.1', ...extra });
  }

  private emitTransition(
    from: GuardianState,
    to: GuardianState,
    event: string,
    guard: string,
    reason: string,
    extra: Partial<GuardianTransitionEvent> = {},
  ): void {
    const transition: GuardianTransitionEvent = {
      hito: extra.hito ?? 'H4.1-H4.5',
      from,
      to,
      event,
      guard,
      reason,
      atMs: this.elapsedMs,
      pos: { ...this.pos },
      facing: this.facing,
      lastKnown: this.lastKnown ? { ...this.lastKnown } : null,
      investigationTarget: this.investigationTarget ? { ...this.investigationTarget } : null,
      patrolNodeIndex: this.patrolNodeIndex,
      targetNodeIndex: this.targetNodeIndex,
      pathValid: this.activePath.length > 0,
      pathLength: this.activePath.length,
      recalculated: false,
      conserved: this.activePath.length > 0,
      inaccessible: false,
      algorithm: this.currentSearchAlgorithm,
      navigationMode: this.currentNavigationMode,
      ...extra,
    };
    this.transitions.push(transition);
    this.onTransition?.(transition);
  }

  private isValidPatrolNode(index: number | undefined): boolean {
    if (index === undefined || !Number.isInteger(index)) return false;
    return isWalkableCell(this.grid, this.graph.nodes[index]);
  }

  private computePath(
    searchAlgorithm: SearchAlgorithm,
    goal: CellCoord | null | undefined,
  ): CellCoord[] | null {
    if (!isWalkableCell(this.grid, goal)) return null;
    const start = {
      x: Math.floor(this.pos.x),
      y: Math.floor(this.pos.y),
    };
    const res = findPath(this.grid, start, goal, searchAlgorithm);
    this.lastExpanded = res.visited;
    this.lastPathLength = res.path?.length ?? 0;
    return res.path;
  }

  private setPath(path: CellCoord[]): void {
    const cur = {
      x: Math.floor(this.pos.x),
      y: Math.floor(this.pos.y),
    };
    const tracked = trackingSetPath(path, cur);
    this.activePath = tracked.activePath;
    this.pathIndex = tracked.pathIndex;
  }

  /** Avanza por la ruta actual; true si llegó al final. */
  private followPath(dt: number, speed: number): boolean {
    const target = this.activePath[this.pathIndex];
    if (!target) return true;
    const result = moveToward(this.pos, target, dt, speed);
    this.pos = result.pos;
    this.facing = result.facing;
    if (result.arrived) {
      this.pathIndex++;
      return this.pathIndex >= this.activePath.length;
    }
    return false;
  }
}

/** Rota `from` hacia `to` a velocidad angular `maxDelta` (rad). */
function rotateToward(from: number, to: number, maxDelta: number): number {
  const diff = normalizeAngle(to - from);
  if (Math.abs(diff) <= maxDelta) return to;
  return from + Math.sign(diff) * maxDelta;
}
