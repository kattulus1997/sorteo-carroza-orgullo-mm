# Release log

## 1.0.0 - 2026-06-29

Estado: publicada.

- URL pública: https://sorteo-carroza-orgullo-mm.vercel.app
- Proyecto Vercel: `kattulus-projects/sorteo-carroza-orgullo-mm`.

- Herramienta estática para el sorteo `Sorteo Carroza del Orgullo - Más Madrid`.
- Carga de CSV local en navegador.
- Resultado con persona ganadora y dos suplentes.
- Acta JSON copiable con semilla, hashes, algoritmo y resultados.
- Código inspeccionable desde ficheros públicos estáticos.
- Diseño basado en las plantillas de Más Madrid y logo local.

Verificación:

- `npm test`
- `node --check app.js && node --check sorteo-core.js && node --check tests/sorteo-core.test.mjs`
- Smoke local con CSV de ejemplo.
- Smoke local con el CSV real: 417 participaciones, 0 avisos.
- Smoke público en Vercel con CSV de ejemplo.
- Comprobación pública de ficheros fuente: `/index.html`, `/styles.css`, `/app.js`, `/sorteo-core.js`.
