# Clima en el tiempo

Dashboard estático y sin conexión para consultar los históricos mensuales guardados en `históricos/`.

## Uso

Abre `index.html` en un navegador moderno. `data.js`, `styles.css` y `app.js` deben permanecer junto a ese archivo. No requiere instalar paquetes ni iniciar un servidor.

## Datos y privacidad

- `data.js` contiene una copia de los cinco Markdown históricos generada al crear la web. Para actualizarla después de editar los Markdown, ejecuta `powershell -ExecutionPolicy Bypass -File .\build-data.ps1` desde esta carpeta.
- Las gráficas, filtros, tabla y asistente se ejecutan en el navegador.
- El asistente local usa reglas deterministas sobre `data.js`; no llama a un modelo remoto, a AEMET, a Internet ni a ningún servicio externo.
- `—` representa un valor no disponible. Las precipitaciones `Ip` se muestran como trazas, no se convierten en milímetros.
- Los archivos de origen contienen resúmenes mensuales, no las observaciones diarias; por eso los extremos muestran el mes, no el día.

## Contenido

- Series mensuales para temperatura media, medias de máximas y mínimas, extremos absolutos y precipitación.
- Precipitación anual, perfil de temperatura por mes, rangos de extremos y tabla filtrable.
- Filtros por estación y años, con búsqueda y paginación en la tabla.
- Chat local para consultas comunes sobre las cinco estaciones cargadas.
