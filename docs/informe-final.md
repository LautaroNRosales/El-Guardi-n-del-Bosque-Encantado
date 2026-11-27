# Informe final

## Estado
Implementado **H4.1–H4.5**, cerrada la documentación del proceso, validado y enviado a GitHub. Commit de implementación: `6865bbffc94a3c2d044e275097bfee464584bb5b`. Este informe puede formar parte de un commit de corrección documental; el **hash final evaluable se obtiene con `git rev-parse HEAD` tras `git push origin main`**. No se declara que la entrega en plataforma ya se completó.

## Resultado
- H4.1 Patrullar puntos cíclicos: robustez, nodos transitables, enlaces válidos, no obstáculos, `patrol=[]`, ciclo, telemetría.
- H4.2 Investigar sonido o última posición conocida: sonido→`alert`, `investigationTarget`, no `lastKnown` por sonido, visión prioridad, no `chase` sólo por sonido, sonido en `search`, no pisar `lastKnown`.
- H4.3 Persecución visual válida: `chase` sólo con `seen=true`, `VISION_NEAR`, LOS/postura, `REPATH_SECONDS`, conservar/recalcular ruta, `PATH_NULL_WAIT_SECONDS`, `GUARDIAN_CHASE_SPEED`, `CAPTURE_DISTANCE`, re-percepción visual, no sonido-confirmación.
- H4.4 Búsqueda temporal: `TRAIL_LOST_SECONDS`, `SEARCH_SECONDS`, `SEARCH_RADIUS`, `SEARCH_STEP_SECONDS`, BFS por anillos, `GUARDIAN_SEARCH_SPEED`, saltar inaccesibles, `return`, re-percepción visual y sonora, no pisar `lastKnown`.
- H4.5 Regreso a patrulla válida: `nearestPatrolNode`, nodo transitable, `PATH_NULL_WAIT_SECONDS`, `GUARDIAN_RETURN_SPEED`, no atravesar, no bloquearse, `return`→`patrol`, punto válido, caso `patrol=[]`.
- Telemetría observable por transición: `GuardianTransitionEvent`, `transitions`, `onTransition`, `hito`, `from`, `to`, `event`, `guard`, `reason`, `atMs`, `pos`, `facing`, `lastKnown`, `investigationTarget`, `goal`, `patrolNodeIndex`, `targetNodeIndex`, `pathValid`, `pathLength`, `recalculated`, `conserved`, `inaccessible`, `algorithm`, `navigationMode`, `source`.
- Separación: `src/perception.ts`, `src/memory.ts`, `src/decision.ts`, `src/search.ts`, `src/pathfinding.ts`, `src/waypoints.ts`, `src/tracking.ts`, `src/locomotion.ts`; `Guardian` orquesta sin importar audio ni APIs del navegador.
- Dominio puro: no Phaser, DOM, `window`, `document`, `AudioContext`, WebAudio en `Guardian` ni módulos puros. Audio/render en `src/game.ts`/`src/audio.ts`.
- No se agregaron dependencias, no se accedió a secretos, no se publicó paquete; `git push` a repositorio público individual con autorización.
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
- Commits/push con permiso. No commits/push/tags sin permiso.
- Revisión de diffs; `git diff --check`.
- Sin secretos, credenciales, datos privados ni razonamientos internos.
- No dependencias nuevas, no red para implementar, no acceso a secretos, no eliminación, no configuración no autorizada.
- `docs/promptdemuestra.md` y `docs/reglasparcial.md` incluidos en Git.

## Validaciones
- `npm.cmd run test` → **228 passed / 228**.
- `npm.cmd run build` → `tsc --noEmit && vite build` **OK**.
- `git diff --check` / `git diff --cached --check` → **OK**.
- Camino principal + caso límite por H4.1–H4.5 en `test/guardian.test.ts`.
- Evidencia reproducible en `docs/evidencia-pruebas.md`.
- Comandos documentados usados: `npm.cmd run test`, `npm.cmd run build`. No se instalaron dependencias. En Windows, `npm.cmd`; en Linux/macOS `npm`.
- `git push origin main` a `origin` `https://github.com/LautaroNRosales/El-Guardi-n-del-Bosque-Encantado.git`.
- No se declara evidencia manual en navegador; evidencia automatizada + build.

## Límites y riesgos pendientes
- Completar entrega en plataforma con URL repo + hash final + herramienta/modelo + comandos + no secretos.
- Commit final evaluable identificado por Git; no se auto-referencia dentro del mismo commit.
- Baseline inicial previa: `a25a9ed`; commits previos `e17ac72`, `e33ab4d`, `6865bbffc94a3c2d044e275097bfee464584bb5b`.
- `npm run build` genera `dist/`; no se edita `dist/` manualmente.
- `Guardian` sigue siendo facade/orquestador; responsabilidades en módulos separados, no única función pura `decision`.
- `canHear` no requiere LOS; por diseño.
- `VISION_MID=5`, `VISION_NEAR=2`, `VISION_FAR=8`, cono 90°, LOS bloqueada por árboles/rocas/altares, hidden no visible/no oído/no capturable según reglas.
- `SEARCH_STEP_SECONDS` pacea siguiente celda; no se promete tiempo exacto por celda en movimiento continuo.
- No se declaran métricas externas A* vs BFS; `lastExpanded`, `lastPathLength`, F2.
- No se resuelve fuera de alcance: combate, coordinación, animaciones, múltiples guardianes, red libre waypoints, etc.
- `docs/promptdemuestra.md` incluye “No implementes todavía”; es prompt de demostración, no estado final. La consigna real es `docs/reglasparcial.md` + autorización humana.
- `reglasparcial.md` dice `tests/`, repo usa `test/`; permite adaptar si artefactos son localizables.

## Scope check
Sólo cambios H4.1–H4.5 + documentación + tests. No cambios de alcance, no dependencias, no secretos, no publicación de paquetes. Código modificado: `src/guardian.ts`, `src/perception.ts`, `src/game.ts`. Tipos `src/types.ts`. Nuevos módulos `src/memory.ts`, `src/decision.ts`, `src/search.ts`, `src/tracking.ts`, `src/locomotion.ts`. Tests `test/guardian.test.ts`. Docs actualizadas. `GDD.md`, `specs/*`, `package.json`, `dist/`, `node_modules/` no modificados manualmente.

## Datos de entrega para plataforma
- URL repositorio público individual: `https://github.com/LautaroNRosales/El-Guardi-n-del-Bosque-Encantado`
- Hash/link commit final evaluable: `git rev-parse HEAD` tras push; commit implementación `6865bbffc94a3c2d044e275097bfee464584bb5b`.
- Herramienta/modelo: OpenCode; modelo no se declara.
- Comandos validación: `npm.cmd run test` → 228 passed; `npm.cmd run build` → OK.
- Declaración: repositorio no contiene secretos, credenciales ni datos privados.
