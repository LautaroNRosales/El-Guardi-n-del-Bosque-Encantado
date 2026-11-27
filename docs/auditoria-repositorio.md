# Auditoría de repositorio

## Baseline actualizada
- Proyecto: **El Guardian del Bosque Encantado**.
- Carpeta raíz: `C:\Users\Usuario\Documents\UNIVERSIDAD\3 AÑO\2026\2 Cuatrimestre\PIAPC\El Guardian del Bosque Encantado`.
- Baseline previa conocida: `a25a9ed`.
- Commits previos con permiso: `e17ac72` (H4.1), `e33ab4d` (H4.2), rama `main`, remoto `origin`.
- No se hace nuevo commit ni push en esta intervención; usuario hará **un solo commit final**. Commit final pendiente.
- `docs/promptdemuestra.md` y `docs/reglasparcial.md` pueden estar **sin trackear**; no se incluyen automáticamente.
- No se modifica `GDD.md`, `specs/*`, `dist/`, `node_modules/`, `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`.
- No se agregan dependencias, no se usa red para implementar, no se accede a secretos, no se publica.
- `npm.cmd run test`, `npm.cmd run build` son comandos documentados usados. Build genera `dist/`; no se edita `dist/` manualmente.

## Instrucciones leídas
- `docs/promptdemuestra.md`
- `docs/reglasparcial.md`
- `README.md`
- `GDD.md`
- `AGENTS.md`
- `docs/arquitectura.md`
- `docs/permisos-recomendados.md`
- `package.json`
- `specs/persecucion.md`
- `specs/patrulla-waypoints.md`
- `specs/busqueda-alternativas.md`
- `specs/generacion-escenario.md`
- código `src/`, pruebas `test/`.

## Rutas y símbolos relevantes
| Tema | Ruta | Símbolos |
|---|---|---|
| Tipos | `src/types.ts` | `CellType`, `GuardianState`, `GuardianTransitionEvent`, `GuardianTransitionSink`, `SearchAlgorithm`, `NavigationMode`, `CellCoord`, `Pos`, `GameMap`, `Waypoint`, `WaypointGraph` |
| Constantes | `src/config.ts` | `GRID_W`, `GRID_H`, `CELL`, `GUARDIAN_PATROL_SPEED`, `GUARDIAN_RETURN_SPEED`, `GUARDIAN_SEARCH_SPEED`, `GUARDIAN_CHASE_SPEED`, `VISION_HALF_ANGLE_DEG`, `VISION_FAR`, `VISION_MID`, `VISION_NEAR`, `HEAR_RUN`, `HEAR_WALK`, `HEAR_CROUCH`, `TRAIL_LOST_SECONDS`, `ALERT_CONFIRM_SECONDS`, `SEARCH_SECONDS`, `SEARCH_RADIUS`, `SEARCH_STEP_SECONDS`, `REPATH_SECONDS`, `PATH_NULL_WAIT_SECONDS`, `CAPTURE_DISTANCE` |
| FSM | `src/guardian.ts` | `Guardian`, `update`, `updatePatrol`, `updateAlert`, `updateChase`, `updateSearch`, `updateReturn`, `startAlert`, `initSearch`, `notifyDisturbance`, `computePath`, `setPath`, `followPath`, `nearestPatrolNode`, `nearestWalkableTo`, `lastKnown`, `investigationTarget`, `trailTimer`, `alertTimer`, `searchTimer`, `searchStepTimer`, `searchCells`, `pathNullTimer`, `repathTimer`, `activePath`, `pathIndex`, `pathGoalKey`, `patrolNodeIndex`, `disturbanceQueue`, `transitions`, `onTransition`, `setState`, `emitTransition` |
| Percepción | `src/perception.ts` | `Perceivable`, `PerceptionResult`, `canSee`, `canHear`, `perceive`, `normalizeAngle`, `VISION_NEAR` |
| Memoria | `src/memory.ts` | `GuardianMemory`, `updateMemory`, `lastKnown`, `investigationTarget`, `trailTimer` |
| Decisión | `src/decision.ts` | `hasValidVisual`, `hasAuditoryCue`, `hasPerception`, `canConfirmChase`, `canReacquireChase`, `nextStateOnReacquire` |
| Búsqueda | `src/search.ts`, `src/pathfinding.ts`, `src/waypoints.ts` | `findPath`, `searchCells`, `isWalkableCell`, `astar`, `bfs`, `bfsArea`, `carve`, `edgePath`, `buildWaypointGraph`, `nearestWalkable` |
| Seguimiento | `src/tracking.ts` | `TrackedPath`, `cellKey`, `setPath`, `remainingPath` |
| Locomoción | `src/locomotion.ts` | `LocomotionResult`, `moveToward` |
| Grilla/LOS | `src/grid.ts` | `Grid`, `isWalkable`, `losClear`, `inBounds`, `at`, `set` |
| Mapa | `src/mapgen.ts` | generación, validación BFS, `carve`, garantía de jugabilidad |
| Jugador | `src/player.ts` | `Player`, `pos`, `facing`, `crouching`, `hidden`, `noiseLevel`, `running`, `moving`, `update`, `inBush`, `canStand`; satisface `Perceivable` |
| Integración | `src/game.ts` | `Guardian.update`, `notifyDisturbance`, `onTransition`, `debugPath`, F1/F2/F3, `lastExpanded`, `lastPathLength`, `lastKnown`, `targetNodeIndex`, selección A*/BFS, navegación |
| Audio | `src/audio.ts`, `src/game.ts` | `AudioEngine`, `alertSting`, `chaseSting`, `window`, `AudioContext`; fuera del dominio `Guardian` |
| Entrada | `src/main.ts`, `src/game.ts` | bucle, input, render, HUD |

## Cómo entra la entrada al comportamiento y dónde se comprueba
- Entrada por `Guardian.update(dt, player: Perceivable, searchAlgorithm, navigationMode)`.
- `Player.update(...)` produce `pos`, `crouching`, `hidden`, `noiseLevel`, `moving`, `running`; `Player` satisface `Perceivable`.
- `Guardian.update(...)` llama a `perceive(this.pos, this.facing, { pos, crouching, hidden, noiseLevel }, this.grid)`.
- `perceive(...)` devuelve `{ seen, heard, distance }`.
- `updateMemory(...)` actualiza `lastKnown`, `investigationTarget`, `trailTimer`.
- `notifyDisturbance(cell)` encola perturbaciones externas (p. ej. altar activado); no actualiza `lastKnown`.
- Navegación `waypoints` usa `edgePath`; navegación `grid` usa `computePath`.
- Búsqueda `astar` o `bfs` usa `SearchAlgorithm`.
- Comprobación actual: `test/guardian.test.ts`, `test/logic.test.ts`; `npm.cmd run test`, `npm.cmd run build`.

## Patrulla actual
- `buildWaypointGraph(map)` construye **8** nodos desde `map.altars`, `map.portal`, centro y 4 cuadrantes; `nearestWalkable` ajusta a celda transitable.
- 15×15: centro `(7,7)`; cuadrantes `(3,3)`, `(11,3)`, `(3,11)`, `(11,11)`.
- Enlaces por A*; `carve` si no hay camino; `union-find` conecta componentes.
- `patrol` ordena vecino más cercano desde nodo inicial por `map.seed`.
- `patrolWaypoints(...)` usa `(patrolNodeIndex + 1) % patrol.length`; no obstáculos; `patrol=[]`; nodo no transitable; edge vacío.
- `patrolGrid(...)` recalcula ruta; `PATH_NULL_WAIT_SECONDS`/saltar objetivo según modo.
- `nearestPatrolNode` sólo nodos transitables; `return` a patrulla válida.

## Hechos comprobados
- FSM de 5 estados: `patrol`, `alert`, `chase`, `search`, `return`.
- H4.1–H4.5 implementados con pruebas.
- `GuardianTransitionEvent` por transición; `transitions`; `onTransition`; `setState`.
- `lastKnown` sólo con `seen=true`; `investigationTarget` sonido; visión prioridad; no `lastKnown` por sonido.
- `chase` sólo con `seen=true`; no `heard` confirma `chase`.
- `VISION_NEAR` implementado.
- `SEARCH_STEP_SECONDS` implementado.
- `PATH_NULL_WAIT_SECONDS`; no obstáculos; no bloqueo.
- `TRAIL_LOST_SECONDS`; `SEARCH_SECONDS`; `SEARCH_RADIUS`; `REPATH_SECONDS`; `ALERT_CONFIRM_SECONDS`; speeds.
- `npm.cmd run test` → **228 passed / 228**; `npm.cmd run build` → OK.
- No Phaser. No DOM/audio APIs en `Guardian` ni módulos puros `memory`, `decision`, `search`, `tracking`, `locomotion`, `perception`. `game.ts`/`audio.ts` capa externa.
- `docs/reglasparcial.md` artefactos obligatorios localizables.

## Supuestos restantes
- `GuardianState` + `src/guardian.ts` es la máquina relevante; no se asume otra.
- `notifyDisturbance` no cuenta como `lastKnown`; sólo `alert` investigación.
- `PerceptionResult` no incluye `sourceCell`; `source` en telemetría/`investigationTarget`.
- `Guardian` sigue como facade/orquestador, aunque responsabilidades estén en módulos separados.
- `SEARCH_STEP_SECONDS` pacea siguiente celda; no se promete tiempo exacto por celda.
- `docs/promptdemuestra.md` y `docs/reglasparcial.md` pueden no estar trackeados.

## Preguntas abiertas / condiciones de detención
- No quedan ambigüedades de diseño pendientes para H4.1–H4.5; user confirmó ambigüedades.
- `VISION_MID` conserva `GDD`, pero con `VISION_NEAR`/agachado se revisa; no se declaran métricas extra.
- `canHear` no requiere LOS; por diseño.
- No se declara `Guardian` como única función pura; facade + módulos puros.
- Commit final pendiente de usuario; no push sin permiso.
