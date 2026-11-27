# Arquitectura

## Estado actual comprobado
- Proyecto TypeScript + Vite, sin Phaser.
- Punto de entrada: `src/main.ts`; juego/render/HUD en `src/game.ts`; audio en `src/audio.ts`.
- Dominio principal: `src/guardian.ts` como facade/orquestador; no importa audio, DOM, Phaser ni APIs del navegador.
- Tipos compartidos: `src/types.ts`.
- Constantes: `src/config.ts`.
- Percepción: `src/perception.ts`.
- Memoria: `src/memory.ts`.
- Decisión: `src/decision.ts` + FSM en `src/guardian.ts`.
- Grilla/LOS: `src/grid.ts`.
- Búsqueda: `src/search.ts`, `src/pathfinding.ts`, `src/waypoints.ts`.
- Seguimiento: `src/tracking.ts`.
- Locomoción: `src/locomotion.ts`.
- Telemetría: `GuardianTransitionEvent`, `GuardianTransitionSink`, `transitions`, `onTransition`.
- Jugador: `src/player.ts` satisface `Perceivable`.
- Pruebas: `test/guardian.test.ts`, `test/logic.test.ts`.
- Scripts documentados en `package.json`: `npm run dev`, `npm run build`, `npm run preview`, `npm run test`.

## Flujo observado
`Game` actualiza `Player`, llama a `Guardian.update(dt, player, searchAlgorithm, navigationMode)`, y `Guardian` llama a `perceive(...)`. `perceive` recibe `guardianPos`, `facing`, `target`, `grid`. `PerceptionResult` devuelve `seen`, `heard`, `distance`. `updateMemory` actualiza memoria. `decision` helpers deciden `seen` vs `heard`. `search` calcula rutas. `tracking` mantiene `activePath`/`pathIndex`. `locomotion` mueve `pos`. `Guardian.notifyDisturbance(...)` encola perturbaciones. F2 consume `debugPath`, `lastExpanded`, `lastPathLength`, `lastKnown`, `targetNodeIndex`, estado y ruta. `game.ts` consume `onTransition` para audio; dominio no importa `audio`.

## Separación exigida
- Percepción separada en `src/perception.ts`.
- Memoria separada en `src/memory.ts`.
- Decisión separada en `src/decision.ts`; `Guardian` orquesta FSM.
- Búsqueda separada en `src/search.ts`, `src/pathfinding.ts`, `src/waypoints.ts`.
- Seguimiento separado en `src/tracking.ts`.
- Locomoción separada en `src/locomotion.ts`.
- Telemetría separada por eventos; no audio en dominio.
- `Guardian` no importa Phaser, DOM, `window`, `document`, `AudioContext`, `audio`, `game`.
- `game.ts`/`audio.ts` capa externa render/audio/DOM.

## Estado actual de la FSM
- `GuardianState`: `patrol`, `alert`, `chase`, `search`, `return`.
- `SearchAlgorithm`: `astar`, `bfs`.
- `NavigationMode`: `grid`, `waypoints`.
- H4.1 patrol; H4.2 alert/investigar; H4.3 chase; H4.4 search; H4.5 return.
- `setState` emite `GuardianTransitionEvent`.
- Estados confirmados en `src/types.ts` y `src/guardian.ts`.

## Telemetría
Cada transición `setState` emite evento observable. Eventos H4.1 `patrol_*`; H4.2 `auditory_perception`, `visual_perception`, `disturbance`, `search_auditory_perception`, `alert_confirm_visual`; H4.3 `alert_confirm_visual`, `path_null_timeout`, `visual_perception_lost`, `search_reacquire_visual`, `return_reacquire_visual`; H4.4 `search_time_expired_or_empty`, `search_cells_unreachable`; H4.5 `return_path_null`, `return_target_inaccessible`, `return_path_null_timeout`, `return_node_reached`. Campos `hito`, `from`, `to`, `event`, `guard`, `reason`, `atMs`, `pos`, `facing`, `lastKnown`, `investigationTarget`, `goal`, `patrolNodeIndex`, `targetNodeIndex`, `pathValid`, `pathLength`, `recalculated`, `conserved`, `inaccessible`, `algorithm`, `navigationMode`, `source`. Sin secretos/razonamientos internos.

## Dominio puro / adaptadores
- No Phaser/DOM/APIs navegador en dominio.
- `Guardian.update` `Perceivable`, no `Player` concreto.
- `memory`, `decision`, `search`, `tracking`, `locomotion` puros.
- Audio/render/DOM sólo `game`/`screens`/`audio`.
