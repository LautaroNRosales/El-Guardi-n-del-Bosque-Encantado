# Permisos recomendados

## Nivel 1 — lectura/búsqueda
Permitido por defecto:
- leer `README.md`, `AGENTS.md`, `GDD.md`, `docs/`, `specs/`, `src/`, `test/`, `package.json`, `tsconfig.json`, `vite.config.ts`;
- buscar rutas y símbolos vinculados;
- registrar evidencia, supuestos y preguntas abiertas;
- no ejecutar comandos en la primera consulta.

## Nivel 2 — escritura documental
Permitido sólo con aprobación humana:
- crear/actualizar `GDD.md`, `AGENTS.md`, `docs/arquitectura.md`, `docs/permisos-recomendados.md`, `docs/auditoria-repositorio.md`, `docs/especificacion.md`, `docs/plan.md`, `docs/registro-intervencion.md`, `docs/evidencia-pruebas.md`, `docs/informe-final.md`.

## Nivel 3 — implementación
Permitido sólo con alcance aprobado y lista de archivos:
- editar `src/` y `test/` sólo según `docs/plan.md`; permiso humano registrado para `src/guardian.ts`, `src/perception.ts`, `src/game.ts`, `src/types.ts`, `src/memory.ts`, `src/decision.ts`, `src/search.ts`, `src/tracking.ts`, `src/locomotion.ts`, `test/guardian.test.ts`, `README.md`, `docs/*`, comandos `npm run test`/`npm run build`;
- cambios pequeños y revisables;
- revisar cada diff antes de continuar;
- no modificar `dist/`, `node_modules/`, `package-lock.json`, `package.json`, `tsconfig.json`, `vite.config.ts` sin consultar.

## Comandos
Permitidos sólo si están documentados o autorizados:
- `npm run test`
- `npm run build`
- `npm run dev` / `npm run preview` sólo con aprobación para ejecución local
No permitido: `npm install`, `npm ci`, `npm publish`, comandos no documentados, red para implementar, publicación, acceso a secretos, eliminación, commits/push/tags sin permiso. Usuario autoriza un solo commit final; esta intervención no hace commit/push.

## Fuera de alcance permanente
- no agregar dependencias;
- no usar red;
- no acceder a secretos/credenciales/datos privados;
- no publicar;
- no incluir razonamientos internos privados en documentación;
- no modificar especificaciones sin acuerdo humano.
