# Auditoría de repositorio

## Baseline
- Proyecto: **El Guardian del Bosque Encantado**.
- Carpeta raíz: `C:\Users\Usuario\Documents\UNIVERSIDAD\3 AÑO\2026\2 Cuatrimestre\PIAPC\El Guardian del Bosque Encantado`.
- No se verificó commit base, commits progresivos ni commit final: no se ejecutaron comandos Git.
- No se modificó código existente. Se crearon artefactos documentales en `AGENTS.md`, `docs/arquitectura.md`, `docs/permisos-recomendados.md`, `docs/auditoria-repositorio.md`, `docs/especificacion.md`, `docs/plan.md`, `docs/registro-intervencion.md`, `docs/evidencia-pruebas.md`, `docs/informe-final.md`.
- No se ejecutó `npm run test`, `npm run build`, `npm run dev`, `npm run preview` ni ningún comando no documentado.
- No se instalaron dependencias, no se usó red, no se accedió a secretos, no se publicó.

## Instrucciones leídas
- `docs/promptdemuestra.md`
- `docs/reglasparcial.md`
- `README.md`
- `GDD.md`
- `AGENTS.md` (creado en esta intervención; no existía antes)
- `docs/arquitectura.md` (creado en esta intervención; no existía antes)
- `docs/permisos-recomendados.md` (creado en esta intervención; no existía antes)
- `package.json`
- `specs/persecucion.md`
- `specs/patrulla-waypoints.md`
- `specs/busqueda-alternativas.md`
- `specs/generacion-escenario.md`

## Rutas y símbolos relevantes
| Tema | Ruta | Símbolos |
|---|---|---|
| Tipos | `src/types.ts` | `CellType`, `GuardianState`, `SearchAlgorithm`, `NavigationMode`, `CellCoord`, `Pos`, `GameMap`, `Waypoint`, `WaypointGraph` |
| Constantes | `src/config.ts` | `GRID_W`, `GRID_H`, `CELL`, `GUARDIAN_PATROL_SPEED`, `GUARDIAN_RETURN_SPEED`, `GUARDIAN_SEARCH_SPEED`, `GUARDIAN_CHASE_SPEED`, `VISION_HALF_ANGLE_DEG`, `VISION_FAR`, `VISION_MID`, `VISION_NEAR`, `HEAR_RUN`, `HEAR_WALK`, `HEAR_CROUCH`, `TRAIL_LOST_SECONDS`, `ALERT_CONFIRM_SECONDS`, `SEARCH_SECONDS`, `SEARCH_RADIUS`, `SEARCH_STEP_SECONDS`, `REPATH_SECONDS`, `PATH_NULL_WAIT_SECONDS`, `CAPTURE_DISTANCE` |
| FSM | `src/guardian.ts` | `Guardian`, `update`, `updatePatrol`, `updateAlert`, `updateChase`, `updateSearch`, `updateReturn`, `startAlert`, `initSearch`, `notifyDisturbance`, `computePath`, `setPath`, `followPath`, `nearestPatrolNode`, `nearestWalkableTo`, `lastKnown`, `trailTimer`, `alertTimer`, `searchTimer`, `searchCells`, `pathNullTimer`, `repathTimer`, `activePath`, `pathIndex`, `pathGoalKey`, `patrolNodeIndex`, `disturbanceQueue` |
| Percepción | `src/perception.ts` | `Perceivable`, `PerceptionResult`, `canSee`, `canHear`, `perceive`, `normalizeAngle` |
| Grilla/LOS | `src/grid.ts` | `Grid`, `isWalkable`, `losClear`, `inBounds`, `at`, `set` |
| Búsqueda | `src/pathfinding.ts` | `astar`, `bfs`, `bfsArea`, `carve`, alcanzabilidad |
| Waypoints | `src/waypoints.ts` | `buildWaypointGraph`, `edgePath`, `nearestWalkable`, anchors, `union-find`, `patrol`, `edges`, `nodes` |
| Mapa | `src/mapgen.ts` | generación, validación BFS, `carve`, garantía de jugabilidad |
| Jugador | `src/player.ts` | `Player`, `pos`, `facing`, `crouching`, `hidden`, `noiseLevel`, `running`, `moving`, `update`, `inBush`, `canStand` |
| Integración | `src/game.ts` | `Guardian.update`, `notifyDisturbance`, `debugPath`, F1/F2/F3, `lastExpanded`, `lastPathLength`, `lastKnown`, `targetNodeIndex`, selección A*/BFS, navegación |
| Audio | `src/audio.ts` | `AudioEngine`, `alertSting`, `chaseSting`, `window`, `AudioContext` |
| Entrada | `src/main.ts`, `src/game.ts` | bucle, input, render, HUD |

## Cómo entra la entrada al comportamiento y dónde se comprueba
- Entrada por `Guardian.update(dt, player, searchAlgorithm, navigationMode)`.
- `Player.update(...)` produce `pos`, `crouching`, `hidden`, `noiseLevel`, `moving`, `running`.
- `Guardian.update(...)` llama a `perceive(this.pos, this.facing, { pos, crouching, hidden, noiseLevel }, this.grid)`.
- `perceive(...)` devuelve `{ seen, heard, distance }`.
- `notifyDisturbance(cell)` encola perturbaciones externas (p. ej. altar activado).
- Navegación `waypoints` usa `edgePath`; navegación `grid` usa `computePath`.
- Búsqueda `astar` o `bfs` usa `SearchAlgorithm`.
- Comprobación actual: `test/guardian.test.ts`, `test/logic.test.ts`; comando documentado `npm run test`. **No ejecutado.**

## Patrulla actual
- `buildWaypointGraph(map)` construye nodos desde `map.altars`, `map.portal`, centro y 4 cuadrantes; `nearestWalkable` ajusta a celda transitable.
- Enlaces por A*; `carve` si no hay camino; `union-find` conecta componentes.
- `patrol` ordena vecino más cercano desde nodo inicial por `map.seed`.
- `patrolWaypoints(...)` usa `(patrolNodeIndex + 1) % patrol.length`.
- `patrolGrid(...)` recalcula ruta; `PATH_NULL_WAIT_SECONDS`/saltar objetivo según modo.

## Hechos comprobados
- Existe FSM de 5 estados; no se asume otra máquina.
- Existen constantes y puntos de patrulla.
- Visión tiene cono 90°, LOS, rangos; oído usa `noiseLevel`.
- Hay separación parcial: `perception.ts`, `pathfinding.ts`, `waypoints.ts`, `grid.ts`.
- Hay pruebas para FSM, percepción, patrulla, A*/BFS, LOS, mapgen, waypoints.
- No existe Phaser.
- `Guardian` no importa Phaser/DOM directamente, pero importa `audio`.
- `src/audio.ts` usa `window`, `AudioContext`, WebAudio.
- `docs/reglasparcial.md` exige artefactos documentales antes de editar.

## Supuestos
- Se asume que `GuardianState` + `src/guardian.ts` es la máquina de estados relevante hasta comprobar otra; no se asume ninguna otra.
- Se asume que `npm run test` y `npm run build` son comandos documentados; no se han ejecutado.
- Se asume que `lastKnown` debe reformularse para cumplir visión prioridad + sólo percepción válida; hay ambigüedad.
- Se asume que telemetría debe ser evento observable por transición; schema pendiente.

## Preguntas abiertas / condiciones de detención
- ¿Cuenta como percepción válida `seen`, `heard`, ambas, o también `notifyDisturbance`?
- ¿La última posición conocida se actualiza con sonido o sólo con visión?
- ¿La confirmación para `chase` exige `seen=true`, como `specs/persecucion.md`, o también `heard=true`, como `src/guardian.ts`?
- ¿`alert` por sonido puede pasar a `chase` sin visión?
- Schema de telemetría: nombres, sink, `atMs`, campos mínimos, privacidad.
- ¿Recalcular ruta por `REPATH_SECONDS`, por cambio de `goal`, por `pathInvalid`, por mapa modificado, o todos?
- ¿Qué hacer ante destino inaccesible en cada hito: recalcular, esperar, saltar nodo, `return`, quedarse en celda válida?
- ¿Usar `SEARCH_STEP_SECONDS` o movimiento continuo en `search`?
- ¿Implementar `VISION_NEAR` o registrar como brecha?
- ¿Separación exacta de módulos antes de código?
