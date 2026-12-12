---
name: aemet-weather
description: Usa este complemento cuando el usuario pregunte por observaciones meteorológicas de una estación AEMET, datos diarios históricos o comparaciones con el año anterior y años de referencia.
---

# Consultas meteorológicas de AEMET

Responde en el idioma del usuario. Aclara la estación mediante nombre, provincia o código AEMET (IDEMA). Si no hay un código inequívoco, usa `search_stations` y pregunta cuál estación quiere; no elijas una estación cercana en silencio.

Para observaciones recientes usa `get_recent_observations`. Para periodos pasados usa `get_daily_data`. Para comparar un periodo, usa `compare_periods`; explica el año de comparación, el número de años de referencia y cualquier dato ausente. Resume temperaturas, precipitación y variables disponibles en los registros, sin inventar valores.

La media calculada por el servidor es la media de las observaciones diarias disponibles para el mismo intervalo de calendario en los años de referencia consultados. No la llames normal climatológica oficial de AEMET. Indica cobertura y número de registros cuando estén disponibles. Si AEMET no devuelve datos para un año, comunica esa limitación.

Pregunta por fechas concretas si faltan. La clave AEMET nunca debe aparecer en respuestas.
