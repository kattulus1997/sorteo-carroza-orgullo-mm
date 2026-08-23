# Sorteo Carroza del Orgullo - Más Madrid

Herramienta estática para cargar un CSV y obtener una persona ganadora con dos suplentes.

Web: https://sorteo-carroza-orgullo-mm.vercel.app

## Uso

1. Abre la web.
2. Carga un CSV con una fila de cabecera.
3. Revisa la vista previa y la cantidad de participaciones.
4. Fija una semilla pública.
5. Pulsa `Sortear`.

El CSV se procesa íntegramente en el navegador. No hay backend, base de datos ni subida de archivos.

## Transparencia

- Código visible: `index.html`, `styles.css`, `app.js` y `sorteo-core.js`.
- Repositorio público: https://github.com/GuilleZubikarai/sorteo-carroza-orgullo-mm
- Algoritmo: SHA-256 + muestreo por rechazo + Fisher-Yates determinista.
- La misma semilla con el mismo CSV genera siempre el mismo resultado.
- El despliegue de Vercel sirve directamente los ficheros fuente estáticos.

## Desarrollo local

```sh
npm test
python3 -m http.server 4173
```

Luego abre `http://localhost:4173`.
