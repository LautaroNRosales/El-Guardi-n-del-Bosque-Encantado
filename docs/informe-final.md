# Informe final

## Estado
**Pendiente.** No hay implementación ni validación final todavía. Este archivo se completa al finalizar H4.1–H4.5.

## Resultado
- Proceso reformulado para cumplir `docs/reglasparcial.md`.
- Artefactos obligatorios creados.
- No se implementó código.
- No se modificó código existente.

## Decisiones
- Usar `docs/reglasparcial.md` + `docs/promptdemuestra.md`.
- Mantener FSM 5 estados si no se registra otra aprobación.
- Constantes y puntos de patrulla confirmados por el humano; no inventar otros.
- Reformular visión prioridad, memoria, telemetría, separación de capas antes de código.
- No inventar decisiones no definidas; detenerse y consultar.

## Controles humanos
- Confirmación de constantes/puntos de patrulla.
- Aprobación requerida para escritura, lista de archivos, comandos, permisos.
- Revisar cada diff.
- Sin dependencias, red, publicación, secretos.

## Validaciones
Pendiente. Ver `docs/evidencia-pruebas.md`. `npm run test` / `npm run build` no ejecutados. Camino principal + caso límite pendientes por H4.1–H4.5.

## Límites y riesgos pendientes
- Baseline/commit no verificado.
- Ambigüedades en `docs/especificacion.md` y `docs/auditoria-repositorio.md`.
- Brechas actuales: `seen || heard`, `lastKnown` por sonido, `VISION_NEAR` no usada, `SEARCH_STEP_SECONDS` no usada, sin telemetría por transición, separación incompleta, `Guardian` importa `audio`.
- Schema de telemetría no aprobado.
- Destino inaccesible detallado; confirmar por hito.

## Scope check
No ha habido cambios de alcance. Sólo documentación. No hay secretos. No hay razonamientos internos privados. No hay `src/` ni `test/` modificados.
