# Guía técnica

## Arquitectura

Web estática pensada para Vercel. No hay servidor, API, base de datos ni variables de entorno.

- `index.html`: estructura y enlaces a fuentes.
- `styles.css`: diseño inspirado en las plantillas de Más Madrid.
- `app.js`: interacción de navegador, carga de archivos y renderizado.
- `sorteo-core.js`: parser CSV, hashing, aleatoriedad determinista y sorteo.
- `assets/logo-mas-madrid.png`: logo local usado por la página.
- `tests/sorteo-core.test.mjs`: comprobación mínima del algoritmo.

## Contrato del sorteo

Cada fila no vacía posterior a la cabecera cuenta como una participación. La herramienta no deduplica ni corrige el CSV automáticamente. Si detecta posibles repeticiones, avisa sin excluirlas.

El sorteo usa:

1. Lista canónica de participaciones.
2. `SHA-256` de esa lista.
3. Semilla pública visible.
4. Bloques `SHA-256(seed|canonicalHash|counter)`.
5. Muestreo por rechazo para evitar sesgo de módulo.
6. Fisher-Yates completo y toma de las tres primeras posiciones.

## Comandos

```sh
npm test
python3 -m http.server 4173
vercel deploy --prod --yes --scope kattulus-projects
```

## Deploy

Desplegar desde la raíz del proyecto. La transparencia se mantiene sirviendo directamente `index.html`, `styles.css`, `app.js` y `sorteo-core.js`.

## Seguridad y privacidad

- No commitear CSV reales.
- No registrar datos personales en docs, tests ni ejemplos.
- No añadir analítica, logs remotos ni almacenamiento local persistente para los CSV.
