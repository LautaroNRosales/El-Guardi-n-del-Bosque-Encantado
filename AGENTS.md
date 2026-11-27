# Instrucciones para agentes

## Idioma y alcance
- Responder en español.
- Trabajar sobre **El Guardian del Bosque Encantado**.
- No implementar fuera del alcance aprobado.
- No crear dependencias, no usar red, no acceder a secretos, no publicar.
- No modificar `dist/`, `node_modules/`, `package-lock.json`, configuración de build ni secretos.
- No eliminar archivos sin consultar.

## Proceso obligatorio (`docs/reglasparcial.md`)
1. Primera consulta con lectura y búsqueda, sin escribir.
2. Leer `README.md`, `AGENTS.md`, arquitectura, permisos, scripts, pruebas, `GDD.md` y `docs/reglasparcial.md`.
3. Definir antes de editar: `GDD.md` + `docs/especificacion.md`.
4. Explorar y planificar: `docs/auditoria-repositorio.md` + `docs/plan.md`.
5. Control humano: matriz de permisos antes de escritura; `docs/registro-intervencion.md`.
6. Implementar en cambios pequeños, revisar cada diff, ejecutar primero la prueba relacionada y luego la validación documentada.
7. Evidencia reproducible: `docs/evidencia-pruebas.md`, camino principal + caso límite.
8. Revisión final: `docs/informe-final.md`, scope check y commit final.

## Permisos mínimos
- Lectura/búsqueda: proyecto.
- Escritura: sólo archivos aprobados por el humano y dentro del alcance.
- Comandos: sólo documentados o autorizados; por defecto `npm run test` y `npm run build`.
- Red, instalación, publicación, secretos, eliminación, configuración y commits requieren consultar.

## Restricciones técnicas
- El dominio no puede importar Phaser, DOM ni APIs del navegador.
- Percepción, memoria, decisión, búsqueda, seguimiento y locomoción permanecen separados.
- Visión tiene prioridad sobre sonido.
- La última posición conocida cambia sólo ante una percepción válida.
- Cada transición produce telemetría observable.
- No asumir máquina de estados sin comprobar código y pruebas.

## Detenerse y consultar
Detenerse si falta una decisión de diseño, permiso, evidencia, comando documentado, criterio verificable, caso límite, condición de detención o si la validación falla sin hipótesis clara. Registrar la situación en `docs/registro-intervencion.md`.
