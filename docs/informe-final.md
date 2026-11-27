# Informe final

## Estado
Implementado **H4.1–H4.5** y cerrada la documentación del proceso. No se hizo commit ni push en esta intervención; el usuario indicó que realizará **un solo commit final**. Este informe queda listo para incluir en ese commit. El **commit final evaluable todavía no está identificado**.

## Resultado
- H4.1 Patrullar puntos cíclicos: robustez, nodos transitables, enlaces válidos, no obstáculos, `patrol=[]`, ciclo, telemetría.
- H4.2 Investigar sonido o última posición conocida: sonido→`alert`, `investigationTarget`, no `lastKnown` por sonido, visión prioridad, no `chase` sólo por sonido, sonido en `search`, no pisar `lastKnown`.
- H4.3 Persecución visual válida: `chase` sólo con `seen=true`, `VISION_NEAR`, LOS/postura, `REPATH_SECONDS`, conservar/recalcular ruta, `PATH_NULL_WAIT_SECONDS`, `GUARDIAN_CHASE_SPEED`, `CAPTURE_DISTANCE`, re-percepción visual, no sonido-confirmación.
- H4.4 Búsqueda temporal: `TRAIL_LOST_SECONDS`, `SEARCH_SECONDS`, `SEARCH_RADIUS`, `SEARCH_STEP_SECONDS`, BFS por anillos, `GUARDIAN_SEARCH_SPEED`, saltar inaccesibles, `return`, re-percepción visual y sonora, no pisar `lastKnown`.
- H4.5 Regreso a patrulla válida: `nearestPatrolNode`, nodo transitable, `PATH_NULL_WAIT_SECONDS`, `GUARDIAN_RETURN_SPEED`, no atravesar, no bloquearse, `return`→`patrol`, punto válido, caso `patrol=[]`.
- Telemetría observable por transición: `GuardianTransitionEvent`, `transitions`, `onTransition`, `hito`, `from`, `to`, `event`, `guard`, `reason`, `atMs`, `pos`, `facing`, `lastKnown`, `investigationTarget`, `goal`, `patrolNodeIndex`, `targetNodeIndex`, `pathValid`, `pathLength`, `recalculated`, `conserved`, `inaccessible`, `algorithm`, `navigationMode`, `source`.
- Separación: `src/perception.ts`, `src/memory.ts`, `src/decision.ts`, `src/search.ts`, `src/pathfinding.ts`, `src/waypoints.ts`, `src/tracking.ts`, `src/locomotion.ts`; `Guardian` orquesta sin importar audio ni APIs del navegador.
- Dominio puro: no Phaser, DOM, `window`, `document`, `AudioContext`, WebAudio en `Guardian` ni módulos puros. Audio/render en `src/game.ts`/`src/audio.ts`.
- No se agregaron dependencias, no se usó red para implementar, no se accedió a secretos, no se publicó; en esta etapa no se hizo commit/push.
- No se inventaron decisiones no definidas; casos límite y límites declarados.

## Decisiones
- Conservar FSM de 5 estados: `patrol`, `alert`, `chase`, `search`, `return`.
- `lastKnown` sólo se actualiza con `seen=true`; sonido usa `investigationTarget`.
- Visión prioridad sobre sonido; `chase` sólo con visión válida; sonido no confirma `chase`.
- `VISION_NEAR` implementado.
- `SEARCH_STEP_SECONDS` implementado.
- `PATH_NULL_WAIT_SECONDS` para destino inaccesible en persecución/retorno.
- `ALERT_CONFIRM_SECONDS`, `TRAIL_LOST_SECONDS`, `SEARCH_SECONDS`, `SEARCH_RADIUS`, `REPATH_SECONDS`, speeds confirmados.
- Puntos de patrulla confirmados; 8 anclas; `nearestWalkable`; A* + union-find + vecino más cercano; sin trayectorias fijas.
- Audio fuera del dominio; `game.ts` consume `onTransition`.
- `docs/promptdemuestra.md` + `docs/reglasparcial.md` son punto de partida.

## Controles humanos
- Confirmación de constantes y puntos de patrulla.
- Confirmación de ambigüedades.
- Permisos explícitos para editar `src/`/`test/`, `npm run test`, `npm run build`.
- Commits/push previos con permiso; esta intervención no hace commit/push; usuario hará un solo commit final.
- Revisión de diffs.
- Sin secretos, credenciales, datos privados ni razonamientos internos.
- No dependencias nuevas, no red para implementar, no publicación, no acceso a secretos, no eliminación, no configuración no autorizada.
- `docs/promptdemuestra.md` y `docs/reglasparcial.md` no se incluyen automáticamente en commits; si son untracked, incluirlos sólo con permiso.

## Validaciones
- `npm.cmd run test` → **228 passed / 228**.
- `npm.cmd run build` → `tsc --noEmit && vite build` **OK**.
- `git diff --check` recomendado antes del único commit final.
- Camino principal + caso límite por H4.1–H4.5 en `test/guardian.test.ts`.
- Evidencia reproducible en `docs/evidencia-pruebas.md`.
- Comandos documentados usados: `npm.cmd run test`, `npm.cmd run build`. No se instalaron dependencias. En Windows, `npm.cmd` equivalente a `npm`.

## Límites y riesgos pendientes
- Un solo commit final pendiente por usuario; commit final no identificado.
- Baseline inicial previa: `a25a9ed`; commits previos `e17ac72`, `e33ab4d`; no se hace nuevo commit en esta etapa.
- `docs/promptdemuestra.md` y `docs/reglasparcial.md` pueden estar sin trackear en local.
- `npm run build` genera `dist/`; no se declara `dist/` modificado manualmente.
- No se ha hecho push en esta intervención.
- `Guardian` sigue siendo facade/orquestador; las responsabilidades están en módulos separados, pero no se reescribe todo el FSM en `decision.ts` única función pura.
- `canHear` no requiere LOS; es por diseño.
- `VISION_MID=5` y `VISION_NEAR=2`, `VISION_FAR=8`, cono 90°, LOS bloqueada por árboles/rocas/altares, hidden no visible/no oído/no capturable según reglas.
- `SEARCH_STEP_SECONDS` pacea siguiente celda; no se promete tiempo exacto por celda en movimiento continuo.
- No se declaran métricas externas de A* vs BFS; `lastExpanded`, `lastPathLength`, F2.
- No se declaran H4.1–H4.5 contra ejecución manual en navegador; evidencia automatizada.
- No se declara URL/commit final de entrega plataforma.
- No se resuelve fuera de alcance: combate, coordinación, animaciones, múltiples guardianes, red libre waypoints, etc.

## Scope check
Sólo cambios H4.1–H4.5 + documentación + tests. No cambios de alcance, no dependencias, no secretos, no publicación. Código modificado: `src/guardian.ts`, `src/perception.ts`, `src/game.ts`. Tipos `src/types.ts`. Nuevos módulos `src/memory.ts`, `src/decision.ts`, `src/search.ts`, `src/tracking.ts`, `src/locomotion.ts`. Tests `test/guardian.test.ts`. Docs actualizadas. No se hace commit en esta etapa.

## Datos de entrega para plataforma
- URL repositorio público individual: `https://github.com/LautaroNRosales/El-Guardi-n-del-Bosque-Encantado`
- Hash/link commit final evaluable: **pendiente; usuario hará un solo commit final**
- Herramienta/modelo: OpenCode; modelo no se declara en este documento.
- Comandos validación: `npm.cmd run test` → 228 passed; `npm.cmd run build` → OK.
- Declaración: repositorio no contiene secretos, credenciales ni datos privados.
