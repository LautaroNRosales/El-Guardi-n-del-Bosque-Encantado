# Plan

## Estado
- No se implementa código en esta etapa.
- Se crea infraestructura documental para cumplir `docs/reglasparcial.md`.
- Baseline Git/commit no verificado; no se ejecutaron comandos.
- Ambigüedades confirmadas por el humano. Requiere aprobación humana explícita de permisos, lista de archivos y comandos antes de escribir `src/` o `test/`.

## Reformulación de proceso

### Ya realizado
1. Exploración read-only inicial.
2. Confirmación humana de constantes y puntos de patrulla.
3. Verificación contra `docs/reglasparcial.md`.
4. Creación/actualización de artefactos obligatorios.

### Artefactos creados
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
No modificado. Ya existe; antes de implementar confirmar que `docs/especificacion.md` no contradice `GDD.md`, `specs/*` ni `docs/reglasparcial.md`.

### Permisos
Ver `docs/permisos-recomendados.md`. Antes de escritura en código, aprobar matriz, archivos y comandos. No dependencias/red/publicación/secretos.

---

## Plan incremental H4.1–H4.5

### H4.1 — Patrullar puntos cíclicos
**Cambio mínimo:** robustez de patrulla; emitir telemetría por transición; conservar `waypoints` y puntos confirmados; no atravesar obstáculos.
**Archivos aplicados:** `src/guardian.ts`, `src/types.ts`, `test/guardian.test.ts`. `src/waypoints.ts` no requirió cambios.
**Verificación:** `npm.cmd run test` → 217 passed; `npm.cmd run build` → `tsc --noEmit && vite build` OK; pruebas H4.1: `patrol_edge_selected`, `patrol_node_reached`, destino inaccesible, `patrol=[]`.
**Riesgo:** romper `patrolNodeIndex`, `edgePath`, `pathGoalKey`, `activePath`.
**Condición de detención:** no hay `graph.patrol`, nodo no transitable, ruta no reproducible, schema de telemetría no aprobado.
**Pendiente:** commit/push sólo con permiso explícito; separación completa de capas no finalizada.

### H4.2 — Investigar sonido o última posición conocida
**Cambio mínimo:** separar memoria; `investigationTarget`; visión prioridad; `alert` no confirma `chase` sólo por sonido.
**Archivos aplicados:** `src/guardian.ts`, `test/guardian.test.ts`. `src/types.ts` ya tenía `investigationTarget`; `src/perception.ts` no requirió cambios.
**Verificación:** `npm.cmd run test` → 220 passed; `npm.cmd run build` OK; sonido sin visión → `alert`; no `lastKnown` por sonido; visión + sonido → visión gana; no percepción → `lastKnown` conservado.
**Riesgo:** contradicción restante en `p.heard` para re-cue durante `alert`; sonido en `search` pendiente H4.4.
**Condición de detención:** no está definido qué es percepción válida ni si sonido actualiza `lastKnown`.

### H4.3 — Persecución con percepción visual válida
**Cambio mínimo:** `chase` sólo con `seen=true` válido; recalcular/conservar ruta; `PATH_NULL_WAIT_SECONDS`.
**Archivos previstos (no aplicados):** `src/perception.ts`, `src/guardian.ts`, `src/pathfinding.ts`, `src/types.ts`, `test/guardian.test.ts`.
**Verificación:** `seen` válido → `chase`; LOS bloqueado/no percepción no; `REPATH_SECONDS=0.5`; `path=null`; no obstáculos. `npm run test`.
**Riesgo:** `p.seen || p.heard`, `VISION_NEAR`, postura/LOS.
**Condición de detención:** criterio visual no definido; permiso no dado.

### H4.4 — Buscar durante tiempo limitado al perder visión
**Cambio mínimo:** `search` BFS por anillos; `SEARCH_SECONDS=10`; `SEARCH_RADIUS=5`; `TRAIL_LOST_SECONDS=3`; `SEARCH_STEP_SECONDS=0.4`; saltar inaccesibles; `return`.
**Archivos previstos (no aplicados):** `src/guardian.ts`, `src/pathfinding.ts`, `src/types.ts`, `src/config.ts`, `test/guardian.test.ts`.
**Verificación:** `chase` pierde visión → `search`; barrido; no re-percepción; tiempo agotado → `return`; celdas inalcanzables; re-percepción. `npm run test`.
**Riesgo:** `p.seen || p.heard`, `lastKnown` nulo, centro no transitable.
**Condición de detención:** sonido en `search` no especificado; schema telemetría.

### H4.5 — Regresar a punto de patrulla válido
**Cambio mínimo:** `return` a `nearestPatrolNode` válido; `GUARDIAN_RETURN_SPEED`; `PATH_NULL_WAIT_SECONDS`; `patrol`.
**Archivos previstos (no aplicados):** `src/guardian.ts`, `src/waypoints.ts`, `src/pathfinding.ts`, `test/guardian.test.ts`.
**Verificación:** `alert` timeout/`search` timeout/`path_null` → `return`; nodo transitable; ruta; llegada → `patrol`. `npm run test`.
**Riesgo:** `graph.patrol=[]`, target no transitable, `path=null`.
**Condición de detención:** no hay punto de patrulla válido; permiso no dado.

---

## Orden de ejecución futuro
1. Aprobar `docs/especificacion.md`, ambigüedades, schema telemetría, lista de archivos, permisos.
2. Verificar baseline/commit (consultar antes de ejecutar Git).
3. H4.1; prueba relacionada; `npm run test`; revisar diff.
4. H4.2; prueba; `npm run test`; revisar diff.
5. H4.3; prueba; `npm run test`; revisar diff.
6. H4.4; prueba; `npm run test`; revisar diff.
7. H4.5; prueba; `npm run test`; revisar diff.
8. `npm run build`.
9. Completar `docs/evidencia-pruebas.md`, `docs/registro-intervencion.md`, `docs/informe-final.md`.

## Evidencia pendiente
`docs/evidencia-pruebas.md`. No se declara criterio cumplido sin evidencia reproducible.

## Registro
`docs/registro-intervencion.md`. Registrar instrucción, acción/tool, resultado observable, decisión humana, correcciones, acciones rechazadas. Sin secretos ni razonamientos internos.

## Condiciones de detención
Detenerse si falta decisión de diseño, permiso, evidencia, comando documentado/autorizado, criterio verificable, caso límite, condición de detención, punto de patrulla válido, percepción válida definida, schema de telemetría, o si validación falla sin hipótesis clara. No inventar solución; registrar y consultar.
