# Arquitectura

## Estado actual comprobado
- Proyecto TypeScript + Vite, sin Phaser.
- Punto de entrada: `src/main.ts`; juego/render/HUD en `src/game.ts`; audio en `src/audio.ts`.
- Dominio principal actual: `src/guardian.ts`.
- Tipos compartidos: `src/types.ts`.
- Constantes: `src/config.ts`.
- Percepción: `src/perception.ts`.
- Grilla/LOS: `src/grid.ts`.
- Pathfinding: `src/pathfinding.ts` (`astar`, `bfs`, `bfsArea`, `carve`, alcanzabilidad).
- Waypoints: `src/waypoints.ts`.
- Mapa: `src/mapgen.ts`; RNG: `src/rng.ts`.
- Jugador: `src/player.ts`.
- Pruebas: `test/guardian.test.ts`, `test/logic.test.ts`.
- Scripts documentados en `package.json`: `npm run dev`, `npm run build`, `npm run preview`, `npm run test`.

## Flujo observado
`Game` actualiza `Player`, llama a `Guardian.update(dt, player, searchAlgorithm, navigationMode)`, y `Guardian` llama a `perceive(...)`. `perceive` recibe `guardianPos`, `facing`, `target`, `grid`. `PerceptionResult` devuelve `seen`, `heard`, `distance`. `Guardian` actualiza memoria, decide transición FSM, calcula ruta, sigue ruta y mueve `pos`. `Guardian.notifyDisturbance(...)` puede encolar perturbaciones. F2 consume `debugPath`, `lastExpanded`, `lastPathLength`, `lastKnown`, `targetNodeIndex`, estado y ruta.

## Estado actual de la FSM
- `GuardianState`: `patrol`, `alert`, `chase`, `search`, `return`.
- `SearchAlgorithm`: `astar`, `bfs`.
- `NavigationMode`: `grid`, `waypoints`.
- Estados confirmados en `src/types.ts` y `src/guardian.ts`; no asumir otra máquina.

## Límites actuales
- `src/guardian.ts` combina percepción, memoria, decisión, búsqueda, seguimiento, locomoción y audio.
- `src/guardian.ts` importa `audio`; `src/audio.ts` usa `window` y WebAudio.
- `lastKnown` actualmente se actualiza si `seen || heard`; no cumple plenamente con visión prioridad + sólo percepción válida.
- `p.seen || p.heard` actualmente puede confirmar `chase`; revisar contra `specs/persecucion.md`.
- `VISION_NEAR` existe pero no se usa en `src/perception.ts`.
- `SEARCH_STEP_SECONDS` existe pero no se usa en `src/guardian.ts`.
- H4.1 añade telemetría observable `GuardianTransitionEvent` para transiciones; F2/audio/estado siguen sin sustituir eventos.

## Arquitectura objetivo para H4.1–H4.5
- Dominio puro, sin Phaser/DOM/APIs del navegador.
- `perception`: pureza, `PerceptionInput`/`PerceptionResult`, sin audio ni render.
- `memory`: `lastKnown`, `investigationTarget`, `trailTimer`, actualización sólo con percepción válida.
- `decision`: FSM + eventos + guardas; sin `window`, audio, render.
- `search`: A*/BFS/BFS-area; sin UI.
- `tracking`: cálculo/conservación/recálculo de ruta; sin render.
- `locomotion`: movimiento; sin decisión ni render.
- `telemetry`: eventos observables por transición; adapter en capa externa.
- Render/audio/DOM sólo en capa `game`/`screens`/`audio`, no en dominio.
