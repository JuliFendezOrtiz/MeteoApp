# Meteorología AEMET Local

Complemento local para consultar OpenData AEMET desde un host compatible con plugins Agent Plugins/MCP en transporte `stdio`.

## Qué incluye

- Búsqueda en el inventario de estaciones climatológicas por nombre, provincia o código IDEMA.
- Observaciones convencionales recientes por estación.
- Datos climatológicos diarios validados para un rango de fechas.
- Comparación del periodo consultado con el mismo periodo del año anterior y hasta diez años previos.
- Instrucciones de conversación en `skills/aemet-weather/SKILL.md` para resolver preguntas y explicar cobertura y limitaciones.

## Requisito: clave AEMET

Solicita una clave gratuita desde [AEMET OpenData](https://opendata.aemet.es/centrodedescargas/obtencionAPIKey). El servidor nunca imprime la clave y la transmite como parámetro de autenticación a la API de AEMET.

En Windows PowerShell, define la clave antes de iniciar el host:

```powershell
$env:AEMET_API_KEY = "TU_CLAVE_AEMET"
```

Instala Python 3.10 o posterior. Desde la carpeta del complemento:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python server.py
```

El último comando inicia el servidor MCP por `stdio`; al ejecutarlo directamente, no esperes una interfaz de consola. En uso normal lo inicia el host.

## Conectar a Codex

Añade el servidor `aemet-meteo-local` del archivo `mcp.json` a la configuración local de plugins/MCP del cliente, conservando el comando `python`, la ruta `${PLUGIN_ROOT}/server.py`, el directorio de trabajo y la variable `AEMET_API_KEY`. Si el cliente no sustituye `${AEMET_API_KEY}` en `mcp.json`, inicia Codex desde una sesión de PowerShell donde ya esté definida, o ajusta el campo `env` según el formato de configuración local que admita esa versión del cliente. Mantén la clave fuera del archivo del complemento y del control de versiones.

En algunos hosts la expansión de `${PLUGIN_ROOT}` depende de que el complemento esté instalado desde su marketplace local. Si se configura el servidor directamente, sustituye ese argumento y `cwd` por la ruta absoluta a esta carpeta.

## Ejemplos

- «Busca estaciones de AEMET en Zaragoza»
- «Dame las observaciones recientes de la estación 9434»
- «Compara la lluvia diaria de Madrid entre el 1 y el 15 de octubre de 2025 con el año pasado y los cinco años anteriores»

## Alcance e interpretación

La comparación solicita al endpoint de valores climatológicos diarios cada intervalo anual. La referencia resume datos disponibles para las mismas fechas de calendario; los años sin registros pueden no estar disponibles. No se etiqueta como normal oficial AEMET. El inventario usado es el de estaciones climatológicas y puede no coincidir exactamente con todas las estaciones de observación convencional.

Los datos y disponibilidad dependen de AEMET, de la estación y de la validez de la clave. Consulta la documentación oficial en [OpenData AEMET](https://opendata.aemet.es/dist/index.html).

## Actualización automática de históricos

El workflow `.github/workflows/update-weather-markdown.yml` ejecuta diariamente el
script `scripts/update_weather_markdown.py` y actualiza el resumen del mes en curso
para las cinco estaciones AEMET incluidas en `históricos/`, con datos publicados
hasta el día anterior. El primer día de cada mes se actualiza el mes anterior.
Los ficheros conservan su estructura y el histórico anterior.

Configura el secreto `AEMET_API_KEY` en **Settings → Secrets and variables → Actions**
del repositorio. El workflow utiliza ese secreto; no guardes la clave en el código.

La ejecución programada se realiza a las 09:00 de `Europe/Madrid` durante todo
el año, tanto en horario de invierno como de verano. Para compensar que GitHub
Actions programa los cron en UTC, el workflow dispone de dos disparadores y deja
continuar únicamente al que coincide con las 09:00 locales. También se puede
lanzar manualmente desde la pestaña **Actions**.
