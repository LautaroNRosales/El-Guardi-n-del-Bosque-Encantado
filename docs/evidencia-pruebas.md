# Evidencia de pruebas

## Estado
H4.1/H4.2 tienen evidencia inicial. Se ejecutó `npm.cmd run test` y `npm.cmd run build` por permiso del humano. Resultado actual: **220 tests passed / 220**; `tsc --noEmit && vite build` **OK**. `npm run build` genera salida `dist/`. H4.1 está en commit `e17ac72`; cambios H4.2 no commiteados; no se hizo commit/push nuevo.

## Evidencia documental creada
- `AGENTS.md`
- `docs/arquitectura.md`
- `docs/permisos-recomendados.md`
- `docs/auditoria-repositorio.md`
- `docs/especificacion.md`
- `docs/plan.md`
- `docs/registro-intervencion.md`
- este `docs/evidencia-pruebas.md`
- `docs/informe-final.md`

## Evidencia preexistente no ejecutada en esta intervención
- `test/guardian.test.ts`
- `test/logic.test.ts`
- `package.json` script `test`: `vitest run`
- `package.json` script `build`: `tsc --noEmit && vite build`
- `README.md` documenta `npm run test`, `npm run build`, `npm run dev`, `npm run preview`.

## Matriz pendiente por criterio
| Hito | Criterio | Camino principal | Caso límite | Comando/secuencia reproducible | Resultado | Versión/commit | Estado |
|---|---|---|---|---|---|---|---|
| H4.1 | Patrulla cíclica; nodos transitables; enlaces válidos; telemetría | sin percepción, `patrol_edge_selected`, `patrol_node_reached`, `patrol_cycle_completed`, ciclo | edge vacío / destino inaccesible / `patrol=[]` | `npm.cmd run test` + `npm.cmd run build`; tests `test/guardian.test.ts` H4.1 | 217 passed; build OK | pendiente commit | Parcial verificado; commit pendiente |
| H4.2 | Investigar sonido o última posición conocida; visión gana; memoria sólo percepción válida | sin `seen`, con `heard`, `patrol`→`alert`, investigar; no `lastKnown` por sonido | sonido + visión; sonido sin ruta; `lastKnown=null`; celda no transitable | `npm.cmd run test` + `npm.cmd run build`; tests H4.2 | 220 passed; build OK | pendiente commit | Parcial verificado; commit pendiente |
| H4.3 | Persecución con percepción visual válida; ruta recalculada/conservada; inaccesible | `seen` válido→`chase`; ruta; movimiento | LOS bloqueado; fuera rango; `hidden`; `path=null`; `lastKnown=null` | H4.2 incluye `alert`→`chase` sólo con `seen`; H4.3 pendiente | parcial | pendiente | Parcial; no declarar H4.3 completo |
| H4.4 | Búsqueda limitada BFS por anillos; `SEARCH_SECONDS`; `SEARCH_RADIUS`; `SEARCH_STEP_SECONDS`; return | `chase` pierde visión→`search`; barrido;→`return` | centro no transitable; celdas inalcanzables; `lastKnown=null`; tiempo límite; re-percepción | pendiente | pendiente | pendiente | No verificado |
| H4.5 | Regreso a punto de patrulla válido; retoma patrulla | `search`/`alert`→`return`;→`patrol`; `nearestPatrolNode` | `patrol=[]`; node no transitable; `path=null`; no válido | pendiente | pendiente | pendiente | No verificado |
| Telemetría | Cada transición emite evento observable | evento `from`,`to`,`event`,`guard`,... | transición por inaccesible; `pathNull`; `lastKnown` null | `GuardianTransitionEvent`, `transitions`, `onTransition`, `npm.cmd run test` | 217 passed | pendiente | Parcial; no se declara completo hasta H4.1–H4.5 |
| Arquitectura | Dominio sin Phaser/DOM/browser; separación capas | tests unitarios dominio | import `audio`/`window`; acoplamiento | pendiente | pendiente | pendiente | No verificado |
| Validación global | `npm run test` + `npm run build` | comandos documentados | caso límite H4.x | `npm.cmd run test`, `npm.cmd run build` | test 220 passed; build OK; caso límite H4.1/H4.2 test | pendiente commit | Parcial H4.1/H4.2 |

## Regla
No reemplazar validación por captura aislada ni afirmación del agente. Si falla: conservar resultado, reproducir, hipótesis, revisar diff, registrar corrección o límite; no declarar cumplido. Evidencia reproducible requiere commit, entorno, criterio, método, resultado, ubicación de salida/prueba.
