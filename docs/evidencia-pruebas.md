# Evidencia de pruebas

## Estado
H4.1–H4.5 implementados y validados. Se ejecutó `npm.cmd run test` y `npm.cmd run build`. Resultado actual: **228 tests passed / 228**; `tsc --noEmit && vite build` **OK**. `npm run build` genera salida `dist/`. Commit de implementación `6865bbffc94a3c2d044e275097bfee464584bb5b`; `git push origin main`; correcciones documentales en commit final `git rev-parse HEAD`.

## Comandos reproducibles
- `npm.cmd run test`
- `npm.cmd run build`
En PowerShell Windows, `npm.cmd`; en Linux/macOS `npm`. No se instalaron dependencias; no se usó red para implementar; no se accedió a secretos.

## Evidencia documental
- `AGENTS.md`
- `docs/arquitectura.md`
- `docs/permisos-recomendados.md`
- `docs/auditoria-repositorio.md`
- `docs/especificacion.md`
- `docs/plan.md`
- `docs/registro-intervencion.md`
- `docs/evidencia-pruebas.md`
- `docs/informe-final.md`

## Matriz por criterio

| Hito | Criterio | Camino principal | Caso límite | Comando/secuencia reproducible | Resultado | Versión/commit | Estado |
|---|---|---|---|---|---|---|---|
| H4.1 | Patrulla cíclica; nodos transitables; enlaces válidos; telemetría | sin percepción, `patrol_edge_selected`, `patrol_node_reached`, `patrol_cycle_completed`, ciclo | edge vacío / destino inaccesible / `patrol=[]` / nodo no transitable | `npm.cmd run test` + `npm.cmd run build`; tests H4.1 | 228 passed; build OK | commit final evaluable | Verificado |
| H4.2 | Investigar sonido o última posición conocida; visión gana; memoria sólo percepción válida | sin `seen`, con `heard`, `patrol`→`alert`, investigar; no `lastKnown` por sonido | sonido + visión; sonido sin ruta; `lastKnown=null`; celda no transitable; sonido en `search` | `npm.cmd run test` + `npm.cmd run build`; tests H4.2/H4.4 | 228 passed; build OK | commit final evaluable | Verificado |
| H4.3 | Persecución con percepción visual válida; ruta recalculada/conservada; inaccesible | `seen` válido→`chase`; ruta; movimiento; `REPATH_SECONDS`; `GUARDIAN_CHASE_SPEED` | LOS bloqueado; fuera rango; `hidden`; agachado fuera de `VISION_NEAR`; `path=null`; `PATH_NULL_WAIT_SECONDS`; `lastKnown=null` | `npm.cmd run test` + `npm.cmd run build`; tests H4.3 | 228 passed; build OK | commit final evaluable | Verificado |
| H4.4 | Búsqueda limitada BFS por anillos; `TRAIL_LOST_SECONDS`; `SEARCH_SECONDS`; `SEARCH_RADIUS`; `SEARCH_STEP_SECONDS`; return | `chase` pierde visión→`search`; barrido; `GUARDIAN_SEARCH_SPEED`;→`return` | centro no transitable; celdas inalcanzables; `lastKnown=null`; tiempo límite; re-percepción; sonido re-cue; no pisar `lastKnown` | `npm.cmd run test` + `npm.cmd run build`; tests H4.4 | 228 passed; build OK | commit final evaluable | Verificado |
| H4.5 | Regreso a punto de patrulla válido; retoma patrulla | `search`/`alert`/`chase`→`return`;→`patrol`; `nearestPatrolNode`; `GUARDIAN_RETURN_SPEED`; `PATH_NULL_WAIT_SECONDS` | `patrol=[]`; node no transitable; `path=null`; no válido; no bloqueo; `return_path_null_timeout`; `return_target_inaccessible` | `npm.cmd run test` + `npm.cmd run build`; tests H4.5 | 228 passed; build OK | commit final evaluable | Verificado |
| Telemetría | Cada transición emite evento observable | `GuardianTransitionEvent`, `transitions`, `onTransition`, `setState`, `hito`, `from`, `to`, `event`, `guard`, `reason`, `atMs`, `pos`, `facing`, `lastKnown`, `investigationTarget`, `goal`, `pathValid`, `pathLength`, `inaccessible`, `algorithm`, `navigationMode`, `source` | transición por inaccesible; `pathNull`; `lastKnown` null; `investigationTarget`; `return_target_inaccessible`; `patrol_no_valid_node` | `npm.cmd run test`; `src/guardian.ts`; `src/types.ts`; `test/guardian.test.ts` | 228 passed | commit final evaluable | Verificado |
| Arquitectura | Dominio sin Phaser/DOM/browser; separación capas | `perception`, `memory`, `decision`, `search`, `tracking`, `locomotion`, `Guardian` facade; audio fuera dominio `game.ts` | import `audio`/`window`; `document`; Phaser; APIs navegador; acoplamiento dominio | `npm.cmd run build`; `grep`; `src/memory.ts`, `src/decision.ts`, `src/search.ts`, `src/tracking.ts`, `src/locomotion.ts`, `src/perception.ts`, `src/guardian.ts` | build OK | commit final evaluable | Verificado |
| `VISION_NEAR` | ≤2 detecta incluso agachado | `src/perception.ts`, `src/config.ts`, test H4.3 | agachado fuera rango / LOS bloqueada / hidden | `npm.cmd run test` | 228 passed | commit final evaluable | Verificado |
| `SEARCH_STEP_SECONDS` | 0.4 pacea siguiente celda en `search` | `src/guardian.ts`, `src/config.ts` | `SEARCH_SECONDS`; celdas inalcanzables; re-barre; `SEARCH_RADIUS` | `npm.cmd run test` | 228 passed | commit final evaluable | Verificado |
| Validación global | `npm run test` + `npm run build` | comandos documentados | caso límite H4.1–H4.5 | `npm.cmd run test`, `npm.cmd run build` | test 228 passed; build OK; camino principal + caso límite por hito | commit final evaluable | Verificado |

## Regla
No reemplazar validación por captura aislada ni afirmación del agente. Si falla: conservar resultado, reproducir, hipótesis, revisar diff, registrar corrección o límite; no declarar cumplido. Evidencia reproducible requiere commit, entorno, criterio, método, resultado, ubicación de salida/prueba. Commit final evaluable `git rev-parse HEAD`; no se auto-referencia dentro del mismo commit.
