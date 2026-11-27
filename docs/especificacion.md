# Especificación de cambio

## Objetivo
Reformular y preparar la progresión **H4.1–H4.5** del Guardián, alineada con `docs/promptdemuestra.md`, `docs/reglasparcial.md`, `GDD.md`, `specs/*`, `AGENTS.md` y el código actual. **No implementar todavía.**

## Alcance
H4.1. Patrullar puntos cíclicos.
H4.2. Investigar un sonido o última posición conocida.
H4.3. Perseguir al jugador cuando exista percepción visual válida.
H4.4. Buscar durante tiempo limitado al perder visión.
H4.5. Regresar a un punto de patrulla válido.

## Fuera de alcance
- Combate.
- Coordinación entre guardias.
- Animaciones complejas.
- Múltiples guardianes.
- Red libre de waypoints, waypoints manuales, cientos de nodos.
- Nuevas dependencias, red, publicación, secretos, comandos no documentados.
- Modificar `dist/`, `node_modules/`, `package-lock.json`, configuración de build.
- Cambiar generación del escenario salvo consumo read-only.
- Implementar código en esta etapa.

## Restricciones
- Dominio sin Phaser, DOM ni APIs del navegador.
- Percepción, memoria, decisión, búsqueda, seguimiento y locomoción separados.
- Visión prioridad sobre sonido.
- Última posición conocida cambia sólo ante percepción válida.
- Cada transición produce telemetría observable.
- Destino inaccesible: no atravesar obstáculos; quedarse en celda válida; telemetría; recalcular/saltar/`return` según hito; no bloquearse.
- Evidencia: camino principal + caso límite; comando o secuencia manual reproducible; resultado; versión/commit.
- Si falta decisión, permiso o evidencia: detenerse y consultar.

## Constantes confirmadas por el humano
Confirmadas por el usuario como propuestas existentes; se usan como base, sin inventar otros valores.

### Movimiento y grilla
- `GRID_W = 15`
- `GRID_H = 15`
- `CELL = 44`
- `GUARDIAN_PATROL_SPEED = 2.0`
- `GUARDIAN_RETURN_SPEED = 3.5`
- `GUARDIAN_SEARCH_SPEED = 3.2`
- `GUARDIAN_CHASE_SPEED = 4.0`
- `CAPTURE_DISTANCE = 0.6`

### Percepción
- `VISION_HALF_ANGLE_DEG = 45` → cono total **90°**
- `VISION_FAR = 8`
- `VISION_MID = 5`
- `VISION_NEAR = 2`
- `HEAR_RUN = 6`
- `HEAR_WALK = 1`
- `HEAR_CROUCH = 0`

### Memoria, alerta, búsqueda, ruta
- `TRAIL_LOST_SECONDS = 3`
- `ALERT_CONFIRM_SECONDS = 4`
- `SEARCH_SECONDS = 10`
- `SEARCH_RADIUS = 5`
- `SEARCH_STEP_SECONDS = 0.4`
- `REPATH_SECONDS = 0.5`
- `PATH_NULL_WAIT_SECONDS = 2`

### Puntos de patrulla
`buildWaypointGraph(...)` usa **8 anclas** ajustadas con `nearestWalkable(...)`:
- los **3 altares** (`map.altars`);
- el **portal** (`map.portal`);
- el **centro** `(floor(w/2), floor(h/2))`;
- **4 cuadrantes**: `(3,3)`, `(w-4,3)`, `(3,h-4)`, `(w-4,h-4)`.

Total: **8 puntos**. En grilla 15×15: centro `(7,7)`; cuadrantes `(3,3)`, `(11,3)`, `(3,11)`, `(11,11)`. Ciclo `(i + 1) % patrol.length`.

## Información que puede usar el espíritu/Guardián
- `dt`, `pos`, `facing`, celda actual.
- `Grid`/mapa transitable; obstáculos; LOS.
- `WaypointGraph`; `patrol`; `edges`; `nodes`.
- `SearchAlgorithm` (`astar`/`bfs`); `NavigationMode` (`grid`/`waypoints`).
- `PerceptionResult` actual: `seen`, `heard`, `distance`. Contrato objetivo puede añadir `sourceCell`; noise level viene en `Perceivable`.
- `lastKnown`, `investigationTarget`, `trailTimer`, `alertTimer`, `searchTimer`, `searchCells`, `pathNullTimer`, `repathTimer`, `activePath`, `pathIndex`, `pathGoalKey`, `patrolNodeIndex`, `disturbanceQueue`.
- Constantes públicas de `src/config.ts`.

## Información que NO debe consultar
- Phaser, DOM, `window`, `document`, CSS, canvas, render, HUD, audio.
- Input crudo del jugador fuera de `PerceptionInput`.
- `Player` completo; sólo usar datos expuestos por percepción.
- `player.pos` si no hay percepción válida.
- `player.hidden`, `crouching`, `noiseLevel`, `running`, `moving` fuera del contrato de percepción.
- `player.altarProgress`, estado de altares, portal, RNG, seed, map seed, objetivos del jugador.
- Secretos, red, `node_modules`, `dist`, logs privados, razonamientos internos.
- `game.ts`, `screens.ts`, `main.ts`, `audio.ts` desde dominio.

## Máquina de estados actual
`src/types.ts` + `src/guardian.ts` confirman 5 estados: `patrol`, `alert`, `chase`, `search`, `return`.
Objetivo: conservar esos nombres salvo aprobación; separar decisión de efectos.

---

# Conductas

## H4.1 — Patrullar puntos cíclicos

**Estado origen:** `patrol`.
**Evento:** `patrol_started`, `patrol_node_reached`, `patrol_cycle_completed`, `patrol_edge_missing`, `patrol_target_inaccessible`, `patrol_no_valid_node`.
**Guarda:** no hay `seen`; no hay `heard` con prioridad; no hay `disturbance` pendiente; `graph.patrol.length > 0`; nodo actual válido/transitable; siguiente nodo válido/transitable; ruta existe; no hay destino inaccesible. En `waypoints`, `edgePath(...)` no vacío. En `grid`, `computePath(...)` no `null`.
**Estado destino:** `patrol`.
**Acción:** seguir enlace precalculado o ruta calculada; mover a `GUARDIAN_PATROL_SPEED`; al llegar `(i+1)%n`; repetir ciclo.

**Datos permitidos:** `dt`, `pos`, `facing`, `grid`, `graph`, `patrol`, `edges`, `nodes`, `navigationMode`, `searchAlgorithm`, `patrolNodeIndex`, `activePath`, `pathIndex`.
**Datos prohibidos:** `player.pos`, `lastKnown`, hidden/noise del jugador, render, audio, input, UI, `dist`.

**Ruta:** en `waypoints`, conservar `edgePath` precalculado; no recalcular si mapa no cambia. En `grid`, recalcular según `REPATH_SECONDS`/path invalid.
**Inaccesible:** no atravesar obstáculos; telemetría; intentar recalcular una vez; si persiste, saltar a siguiente nodo válido si existe; si no hay nodo válido, quedarse en celda transitable + `PATH_NULL_WAIT_SECONDS` + `return` o `patrol` bloqueado con evento.
**Prueba camino principal:** sin percepción, `patrol` recorre `patrol[0]→patrol[1]→...→patrol[n-1]→patrol[0]`, todos nodos transitables, enlaces sin obstáculos, `patrolNodeIndex` cíclico. Comando/secuencia reproducible a definir; no ejecutado.
**Caso límite:** `edgePath` vacío / destino inaccesible / `patrol` vacío / nodo no transitable. No avanzar sobre obstáculo; no bloquearse; telemetría.
**Capas/rutas/pruebas:** `perception`, `memory`, `decision`, `search`, `tracking`, `locomotion`; `src/waypoints.ts`, `src/pathfinding.ts`, `src/guardian.ts`, `src/types.ts`, `src/config.ts`, `test/guardian.test.ts`, `test/logic.test.ts`, `npm run test`.

## H4.2 — Investigar sonido o última posición conocida

**Estado origen:** `patrol`.
**Evento:** `auditory_perception`, `sound_source_available`, `last_known_available`, `disturbance`, `investigation_target_inaccessible`, `investigation_timeout`.
**Guarda:** no `seen` con prioridad; `heard=true`; `noiseLevel > 0`; noise dentro `HEAR_RUN`/`HEAR_WALK`; no `hidden`; noise real; source cell válida; o `lastKnown`/`investigationTarget` válido; no `disturbance` contradictoria; `ALERT_CONFIRM_SECONDS` no vencido.
**Estado destino:** `alert`.
**Acción:** girar hacia fuente; investigar celda más cercana transitable; calcular ruta; mover; no confirmar `chase` sólo por sonido.

**Visión prioridad:** si `seen=true`, gana sobre `heard=true`.
**Última posición conocida:** sólo cambia ante percepción válida. Sonido no debe inventar posición exacta; `investigationTarget` separado de `lastKnown` visual.
**Datos permitidos:** source cell, `noiseLevel`, `lastKnown`, `investigationTarget`, `disturbance`, `pos`, `facing`, `grid`, `dt`, constantes.
**Datos prohibidos:** hidden sin regla, input crudo, render/audio, `Player` completo, altar/portal, seed, UI.

**Ruta:** calcular a celda transitable más cercana; conservar ruta si target no cambia; recalcular si target/mapa cambia o path invalid.
**Inaccesible:** no atravesar; elegir celda transitable cercana; telemetría; si no hay ruta, `return` tras `PATH_NULL_WAIT_SECONDS`.
**Prueba camino principal:** sin `seen`, con `heard`/`disturbance`, `patrol`→`alert`, fuente investigada, sin actualizar `lastKnown` sin percepción válida.
**Caso límite:** sonido en celda no transitable; sonido + visión simultáneos (visión gana); sonido sin ruta; `lastKnown=null`.
**Capas/rutas/pruebas:** `perception`, `memory`, `decision`, `search`, `tracking`, `locomotion`; `src/perception.ts`, `src/guardian.ts`, `src/player.ts`, `test/guardian.test.ts`, `npm run test`.

## H4.3 — Perseguir al jugador con percepción visual válida

**Estado origen:** `alert`, `chase`, `search`, `return`.
**Evento:** `visual_perception_valid`, `visual_perception_refreshed`, `visual_perception_lost`, `repath_due`, `goal_changed`, `path_null`.
**Guarda:** `seen=true`; no `hidden`; LOS libre; dentro cono 90°; dentro rango según `VISION_FAR`/`VISION_MID`/`VISION_NEAR`; reglas de postura; no oculto en arbusto; percepción válida; no bloqueado por obstáculo.
**Estado destino:** `chase`.
**Acción:** actualizar `lastKnown` sólo por percepción válida; calcular ruta a `lastKnown`/posición visual válida; mover a `GUARDIAN_CHASE_SPEED`; re-perseguir si cambia.

**Visión prioridad:** `seen` gana sobre `heard`. `heard` no confirma `chase` por sí solo.
**Datos permitidos:** `seen`, `sourceCell`, `lastKnown`, `pos`, `facing`, `grid`, `dt`, `searchAlgorithm`, `activePath`, `pathGoalKey`, `repathTimer`, constantes.
**Datos prohibidos:** `player.pos` sin `seen`, hidden inference, input, render/audio, UI, secrets, altar/portal.

**Ruta:** recalcular cada `REPATH_SECONDS=0.5` o si `pathGoalKey` cambia; conservar `activePath` si sigue válido; invalidar si obstáculo/ruta inválida; no recalcular si no cambia.
**Inaccesible:** no atravesar obstáculos; `pathNullTimer`; `PATH_NULL_WAIT_SECONDS=2`; `return`; quedarse en celda válida; no bloquearse; telemetría.
**Prueba camino principal:** `seen=true` válido → `chase`; ruta válida; `lastKnown` actualizado; movimiento.
**Caso límite:** LOS bloqueado; fuera de cono/rango; `hidden=true`; `path=null`; `lastKnown=null`.
**Capas/rutas/pruebas:** `perception`, `memory`, `decision`, `search`, `tracking`, `locomotion`; `src/perception.ts`, `src/pathfinding.ts`, `src/guardian.ts`, `test/guardian.test.ts`, `npm run test`.

## H4.4 — Buscar durante tiempo limitado al perder visión

**Estado origen:** `chase`.
**Evento:** `visual_perception_lost`, `trail_expired`, `search_cell_reached`, `search_cell_unreachable`, `search_time_expired`, `reacquire_visual`, `auditory_perception`.
**Guarda:** no `seen`; `trailTimer >= TRAIL_LOST_SECONDS=3` o `atGoal && lostForAWhile`; `lastKnown` válido o fallback celda actual; `SEARCH_SECONDS=10`; `SEARCH_RADIUS=5`; celdas transitables; `SEARCH_STEP_SECONDS=0.4` si se usa por celda.
**Estado destino:** `search`.
**Acción:** BFS por anillos alrededor de `lastKnown`; recorrer celdas accesibles; mover a `GUARDIAN_SEARCH_SPEED`; si re-percibe válidamente `chase`; si tiempo agotado `return`.

**Visión prioridad:** `seen=true` → `chase`. Sonido no equivale a visión; sonido en `search` puede re-investigar `alert` sin pisar `lastKnown`. **Pendiente confirmar.**
**Datos permitidos:** `lastKnown`, `pos`, `grid`, `searchCells`, `searchIndex`, `searchTimer`, `dt`, `trailTimer`, `SEARCH_RADIUS`, `SEARCH_SECONDS`, `SEARCH_STEP_SECONDS`.
**Datos prohibidos:** `player.pos` sin percepción válida, hidden, input, render/audio, UI, secrets.

**Ruta:** BFS-area sobre `lastKnown`; conservar lista `searchCells`; recalcular si `lastKnown` cambia por percepción válida o mapa cambia; saltar celdas inalcanzables.
**Inaccesible:** saltar celda; no atravesar; si no hay celdas/ruta → `return`; quedarse válido; telemetría.
**Prueba camino principal:** `chase` pierde visión → `search`, barrido BFS por anillos, sin re-percepción, `SEARCH_SECONDS` → `return`.
**Caso límite:** `lastKnown=null`; centro no transitable; celdas inalcanzables; `SEARCH_SECONDS` vencido; re-percepción al límite.
**Capas/rutas/pruebas:** `memory`, `decision`, `search`, `tracking`, `locomotion`; `src/pathfinding.ts`, `src/guardian.ts`, `test/guardian.test.ts`, `npm run test`.

## H4.5 — Regresar a un punto de patrulla válido

**Estado origen:** `alert`, `search`, `chase`, `return`.
**Evento:** `return_requested`, `alert_timeout`, `search_time_expired`, `path_null`, `return_node_reached`, `return_target_inaccessible`.
**Guarda:** no `seen`/`heard` con prioridad; target patrol node válido/transitable; `graph.patrol` no vacío; ruta existe.
**Estado destino:** `return` → `patrol`.
**Acción:** `nearestPatrolNode(...)`; `computePath(...)`; mover a `GUARDIAN_RETURN_SPEED`; al llegar fijar `patrolNodeIndex`; `patrol`.

**Datos permitidos:** `pos`, `grid`, `graph`, `patrol`, `nodes`, `patrolNodeIndex`, `activePath`, `searchAlgorithm`, `dt`.
**Datos prohibidos:** render/audio, UI, input, `player.pos` sin percepción válida, `lastKnown` no válido, secrets.

**Ruta:** calcular si `activePath` vacío/no válido; conservar si sigue válido; recalcular si target/mapa cambia.
**Inaccesible:** no atravesar; quedarse en celda válida; telemetría; elegir otro `patrol` node válido; si no hay, `patrol` en celda válida o `return`/`patrol` con evento; `PATH_NULL_WAIT_SECONDS`.
**Prueba camino principal:** desde `search`/`alert`/`chase`, `return` a nodo transitable, llegada, `patrol`.
**Caso límite:** `graph.patrol=[]`; node no transitable; `path=null`; `nearestPatrolNode` no encuentra.
**Capas/rutas/pruebas:** `decision`, `search`, `tracking`, `locomotion`, `memory`; `src/waypoints.ts`, `src/pathfinding.ts`, `src/guardian.ts`, `test/guardian.test.ts`, `npm run test`.

---

## Telemetría observable por transición
Cada transición debe emitir evento. **Schema propuesto; confirmar antes de implementar.**
- `hito`
- `from`
- `to`
- `event`
- `guard`
- `reason`
- `atMs`
- `pos`
- `facing`
- `lastKnown`
- `investigationTarget`
- `goal`
- `patrolNodeIndex`
- `targetNodeIndex`
- `pathValid`
- `pathLength`
- `recalculated`
- `conserved`
- `inaccessible`
- `algorithm`
- `navigationMode`
- `source`
No incluir secretos, datos privados, input no relacionado ni razonamientos internos.

## Criterios verificables
Cada hito requiere prueba automática o secuencia manual reproducible con estímulo + resultado observable/probado, transición, ruta válida, memoria conservada, fallo explícito ante destino inaccesible, camino principal + caso límite, comando, resultado, commit/versión.

## Brechas actuales
- H4.1–H4.5 implementados; `lastKnown` sólo con `seen`; `investigationTarget` para sonido; `chase` sólo con `seen`; `updateSearch` re-cue visual→`chase`, sonido→`alert`, no pisa `lastKnown`.
- `VISION_NEAR` implementado.
- `SEARCH_STEP_SECONDS` implementado.
- Telemetría `GuardianTransitionEvent`; schema validado con `npm.cmd run test`; `transitions` + `onTransition`.
- Separación: `memory`, `decision`, `search`, `tracking`, `locomotion`, `perception`; `Guardian` facade/orquestador; no `audio` en dominio.
- `PATH_NULL_WAIT_SECONDS`, `REPATH_SECONDS`, `TRAIL_LOST_SECONDS`, `SEARCH_SECONDS`, `SEARCH_RADIUS`, `ALERT_CONFIRM_SECONDS`; inaccesible no obstáculos/no bloqueo.
- `Guardian` no `Player` concreto; `Perceivable`.
- `VISION_MID` conserva GDD; con `VISION_NEAR`/agachado se revisa; no se declaran métricas extra.
- `canHear` sin LOS; por diseño.
- Commit final evaluable con permiso; no push sin permiso.
