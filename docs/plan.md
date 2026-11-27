# Plan

## Estado
H4.1–H4.5 implementados. Código pequeño, revisable, con pruebas. Validación `npm.cmd run test` → **228 passed**; `npm.cmd run build` → **OK**. Commit/push con permiso. Baseline previa `a25a9ed`; commits previos `e17ac72`, `e33ab4d`, `6865bbffc94a3c2d044e275097bfee464584bb5b`; commit final evaluable `git rev-parse HEAD`.

## Reformulación de proceso

### Realizado
1. Exploración read-only inicial.
2. Confirmación humana de constantes y puntos de patrulla.
3. Confirmación de ambigüedades.
4. Verificación contra `docs/reglasparcial.md`.
5. Artefactos obligatorios creados/actualizados.
6. Permisos mínimos y control humano.
7. Implementación H4.1–H4.5 + pruebas.
8. Validación `npm.cmd run test`, `npm.cmd run build`.
9. Evidencia y revisión final actualizadas.

### Artefactos
- `AGENTS.md`
- `docs/arquitectura.md`
- `docs/permisos-recomendados.md`
- `docs/auditoria-repositorio.md`
- `docs/especificacion.md`
- `docs/plan.md`
- `docs/registro-intervencion.md`
- `docs/evidencia-pruebas.md`
- `docs/informe-final.md`

### `GDD.md`
No modificado. Confirmar que `docs/especificacion.md` no contradice `GDD.md`, `specs/*`, `docs/reglasparcial.md`. `docs/promptdemuestra.md` punto de partida.

### Permisos
Ver `docs/permisos-recomendados.md`. Permiso humano para `src/`/`test/`, `npm run test`, `npm run build`. No dependencias, no red para implementar, no publicación, no secretos. Commits/push sin permiso no; commit/push final con permiso.

---

## Plan incremental H4.1–H4.5

### H4.1 — Patrullar puntos cíclicos
**Cambio:** robustez; telemetría; puntos confirmados; no obstáculos; `patrol=[]`; ciclo; `edgePath`; `navigationMode`.
**Archivos:** `src/guardian.ts`, `src/types.ts`, `test/guardian.test.ts`.
**Verificación:** `npm.cmd run test` → 228; `npm.cmd run build` OK; `patrol_edge_selected`, `patrol_node_reached`, `patrol_cycle_completed`, destino inaccesible, `patrol=[]`.
**Riesgo/condición:** `patrolNodeIndex`, `edgePath`, `pathGoalKey`, `activePath`; sin punto válido no avanzar sobre obstáculo; no bloqueo.

### H4.2 — Investigar sonido o última posición conocida
**Cambio:** `alert`; investigar; `investigationTarget`; `memory.ts`; `lastKnown` sólo `seen`; visión prioridad; no `chase` sólo sonido; sonido en `search`.
**Archivos:** `src/guardian.ts`, `src/memory.ts`, `src/decision.ts`, `src/types.ts`, `test/guardian.test.ts`.
**Verificación:** sonido sin visión→`alert`; no `lastKnown` por sonido; visión+sonido→visión gana; no percepción→`lastKnown`; `ALERT_CONFIRM_SECONDS`.
**Riesgo/condición:** percepción válida definida; `lastKnown` no por sonido; fuente inaccesible.

### H4.3 — Persecución con percepción visual válida
**Cambio:** `chase` sólo `seen=true`; `canConfirmChase`/`canReacquireChase`; `VISION_NEAR`; LOS/postura; `lastKnown` sólo visión; recalcular/conservar; `REPATH_SECONDS`; `PATH_NULL_WAIT_SECONDS`; `GUARDIAN_CHASE_SPEED`; `CAPTURE_DISTANCE`; `search` en `PATH_NULL_WAIT_SECONDS`/`TRAIL_LOST_SECONDS`.
**Archivos:** `src/guardian.ts`, `src/perception.ts`, `src/search.ts`, `src/tracking.ts`, `src/locomotion.ts`, `src/decision.ts`, `test/guardian.test.ts`.
**Verificación:** `seen`→`chase`; LOS bloqueado no; `hidden` no; agachado ≤`VISION_NEAR`; `path=null`; inaccesible; re-percepción; no obstáculos.
**Riesgo/condición:** no confirmar `chase` por sonido; no `lastKnown` sin `seen`; destino inaccesible.

### H4.4 — Buscar durante tiempo limitado al perder visión
**Cambio:** `search`; `TRAIL_LOST_SECONDS=3`; `SEARCH_SECONDS=10`; `SEARCH_RADIUS=5`; `SEARCH_STEP_SECONDS=0.4`; BFS por anillos; `bfsArea`; `GUARDIAN_SEARCH_SPEED`; saltar inalcanzables; `return`; re-percepción visual→`chase`; sonido→`alert`; no pisar `lastKnown`.
**Archivos:** `src/guardian.ts`, `src/search.ts`, `src/pathfinding.ts`, `src/config.ts`, `test/guardian.test.ts`.
**Verificación:** `chase`→`search`; barrido; no re-percepción; tiempo→`return`; inalcanzables; re-percepción; sonido re-cue.
**Riesgo/condición:** `lastKnown` nulo; centro no transitable; no bloqueo; `SEARCH_STEP_SECONDS` no sustituye `SEARCH_SECONDS`.

### H4.5 — Regresar a un punto de patrulla válido
**Cambio:** `return`; `nearestPatrolNode`; nodo transitable; `PATH_NULL_WAIT_SECONDS`; `GUARDIAN_RETURN_SPEED`; no atravesar; no bloqueo; `return`→`patrol`; `patrolNodeIndex`; `patrol=[]`; `return_target_inaccessible`; `return_path_null_timeout`.
**Archivos:** `src/guardian.ts`, `src/search.ts`, `src/waypoints.ts`, `src/pathfinding.ts`, `test/guardian.test.ts`.
**Verificación:** `alert`/`search`/`path_null`→`return`; nodo transitable; ruta; llegada→`patrol`; inaccesible.
**Riesgo/condición:** `patrol=[]`; target no transitable; `path=null`; no punto válido; no bloqueo.

---

## Separación
- Percepción: `src/perception.ts`.
- Memoria: `src/memory.ts`.
- Decisión: `src/decision.ts` + FSM.
- Búsqueda: `src/search.ts`, `src/pathfinding.ts`, `src/waypoints.ts`.
- Seguimiento: `src/tracking.ts`.
- Locomoción: `src/locomotion.ts`.
- `Guardian` facade/orquestador; no audio; no DOM; no Phaser; `game.ts` audio/render adapter.
- `Guardian.update` `Perceivable`.

## Orden de ejecución
1. Confirmar espec/ambigüedades/permisos. Realizado.
2. Verificar baseline. Realizado previo; no nuevo commit.
3. H4.1–H4.5 con prueba relacionada + `npm run test` + diff. Realizado.
4. `npm run build`. Realizado.
5. `docs/evidencia-pruebas`, `docs/registro-intervencion`, `docs/informe-final`. Realizado.
6. Usuario hace un solo commit final; identificar hash; no push sin permiso.

## Condiciones de detención
Detenerse si falta decisión de diseño, permiso, evidencia, comando documentado/autorizado, criterio verificable, caso límite, condición de detención, punto de patrulla válido, percepción válida, schema telemetría, o validación falla sin hipótesis clara. No inventar; registrar y consultar. No commits/push sin permiso.
