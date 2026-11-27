# Registro de intervención

No incluye claves, datos privados, secretos ni razonamientos internos del modelo.

## Registro

| # | Instrucción resumida | Acción / herramienta | Resultado observable | Decisión humana / nota |
|---|---|---|---|---|
| 1 | Analizar `docs/promptdemuestra.md` como punto de partida | `read docs/promptdemuestra.md` | Contenido leído; fases, restricciones, orden de salida | No modificar; no implementar |
| 2 | Proponer empezar Fase 1 read-only | Consulta al usuario | Usuario confirma continuar | Sólo lectura |
| 3 | Confirmar constantes y puntos de patrulla propuestos | Mensaje del usuario | Usuario confirma constantes/puntos | Base confirmada; sin inventar valores |
| 4 | Verificar proceso contra `docs/reglasparcial.md` | `read docs/reglasparcial.md`, `read docs/promptdemuestra.md`, `glob`, `grep`, `read` de `README`, `GDD`, `package.json`, `specs`, `src`, `test` | No cumple plenamente; faltan artefactos, permisos, evidencia, registro, revisión; hay brechas técnicas | Reformular antes de implementar |
| 5 | No pasar a implementación sin artefactos | Plan reformulado | Condiciones de detención listadas | No implementar todavía |
| 6 | Usuario dice “Crea lo que sea necesario para continuar” | `write` documental + `edit` corrección | Crear `AGENTS.md`, `docs/arquitectura.md`, `docs/permisos-recomendados.md`, `docs/auditoria-repositorio.md`, `docs/especificacion.md`, `docs/plan.md`, `docs/registro-intervencion.md`, `docs/evidencia-pruebas.md`, `docs/informe-final.md` | No código existente modificado; no comandos; no dependencias; no red; no secretos; no publicación |
| 7 | Sistema indica instrucciones `AGENTS.md` | Lectura de instrucciones generadas | Aplicar `AGENTS.md` | Español; proceso `reglasparcial`; permisos mínimos; restricciones técnicas |
| 8 | Usuario confirma ambigüedades y pregunta si se puede continuar con el plan del parcial | Revisar `docs/reglasparcial.md`, `docs/especificacion.md`, `docs/auditoria-repositorio.md`, `docs/plan.md`, `docs/permisos-recomendados.md`; registrar confirmación | Artefactos obligatorios presentes; etapas `Definir antes de editar` y `Explorar y planificar` completas; evidencia y revisión final pendientes | No habilitar escritura en `src/`/`test/` sin aprobación explícita de permisos/lista de archivos/comandos; no inventar |
| 9 | Usuario confirma permisos, pide permiso para commits/push y comenzar plan del parcial | `edit src/guardian.ts`, `edit src/types.ts`, `edit test/guardian.test.ts`; `npm.cmd run test`; `npm.cmd run build` | H4.1 implementado parcialmente; telemetría `GuardianTransitionEvent`; robustez `patrol=[]`, nodo no transitable, edge vacío; **217 tests passed**; **build OK**; `dist/` generado por build; docs actualizados | Permiso commits/push **solicitado, no otorgado**; no commit/push; H4.1 no cierra H4.1–H4.5; separación completa pendiente |
| 10 | Usuario autoriza y pide commit/push | `git diff`, `git add`, `git commit`, `git push origin main` | H4.1 commit `e17ac72`, push `a25a9ed..e17ac72 main -> main`; `git diff --cached --check` OK | No se incluyeron `docs/promptdemuestra.md` ni `docs/reglasparcial.md` untracked |
| 11 | Usuario reitera consignas `reglasparcial.md`, continuar plan, sólo pedir permiso para commit/push | `edit src/guardian.ts`, `edit test/guardian.test.ts`, docs; `npm.cmd run test`; `npm.cmd run build` | H4.2 parcial: sonido→`alert`, investiga; `lastKnown` sólo `seen`; `investigationTarget`; visión prioridad; `chase` sólo `seen`; **220 tests passed**; **build OK** | No commit/push nuevo; pedir permiso explícito |
| 12 | Usuario: “Implementa todo lo que falta, voy hacer un solo commit al final” | `edit src/guardian.ts`, `src/perception.ts`, `src/game.ts`, `src/types.ts`, `src/memory.ts`, `src/decision.ts`, `src/search.ts`, `src/tracking.ts`, `src/locomotion.ts`, `test/guardian.test.ts`, docs, README; `npm.cmd run test`; `npm.cmd run build`; `git diff --check` | H4.3/H4.4/H4.5; `VISION_NEAR`; `SEARCH_STEP_SECONDS`; `PATH_NULL_WAIT_SECONDS`; `lastKnown` sólo `seen`; `investigationTarget`; `chase` sólo `seen`; no `audio` dominio; `Perceivable`; `GuardianTransitionEvent`; separación `memory`/`decision`/`search`/`tracking`/`locomotion`; `npm run build` genera `dist/`; **228 tests passed**; **build OK**; **git diff --check OK** | No commit/push en esta etapa; usuario hará un solo commit final |
| 13 | Usuario pide commit/push final `Hace el commit y el push al github` | `git add -A`, `git diff --cached --check`, `git commit`, `git push origin main`, `git status` | **228 passed**; build OK; `git push e33ab4d..6865bbf main -> main`; working tree limpio; incluidos `docs/promptdemuestra.md`, `docs/reglasparcial.md`, módulos puros | Commit `6865bbffc94a3c2d044e275097bfee464584bb5b` |
| 14 | Usuario pide push final a todos los archivos `Hace un push final a todos los archivos del github.` | corregir docs stale; `git add -A`; `git commit`; `git push origin main`; `git diff --check`; `git status` | commit de corrección documental; push final; no modificar `GDD`/`specs`/`dist`/`node_modules`; no secretos; **228 passed**; build OK | hash final con `git rev-parse HEAD` tras push |

## Correcciones
- Corregida enumeración de puntos de patrulla en `docs/especificacion.md`: **8 puntos**, no 9.
- Actualizado conteo `npm run test`: **228 passed**.
- Corregida `VISION_NEAR`.
- Corregido `SEARCH_STEP_SECONDS`.
- Corregido `lastKnown` sólo `seen`.
- Corregido `chase` sólo `seen`.
- Corregida `PATH_NULL_WAIT_SECONDS`.
- Corregida separación de capas.
- Removido `audio` del dominio.
- `docs/informe-final.md`, `docs/evidencia-pruebas.md`, `docs/plan.md`, `docs/auditoria-repositorio.md`, `docs/arquitectura.md`, `docs/especificacion.md`, `docs/permisos-recomendados.md`, `README.md` actualizados.

## Acciones rechazadas / no realizadas
- No implementar fuera de H4.1–H4.5.
- No modificar `GDD.md`.
- No modificar `docs/promptdemuestra.md` ni `docs/reglasparcial.md`.
- No modificar `dist/`, `node_modules/`, `package-lock.json`, `package.json`, `tsconfig.json`, `vite.config.ts`.
- No instalar dependencias.
- No usar red para implementar.
- No acceder a secretos.
- No publicar.
- No hacer commits/push/tags sin permiso; commit/push final con permiso humano.
