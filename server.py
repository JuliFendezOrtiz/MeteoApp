"""Local MCP server for AEMET OpenData."""
import json
import os
import sys
from datetime import date, datetime, timedelta
from statistics import mean
from urllib.parse import quote

import requests
from mcp.server.fastmcp import FastMCP

BASE = "https://opendata.aemet.es/opendata"
API_KEY = os.environ.get("AEMET_API_KEY", "").strip()
SESSION = requests.Session()
SESSION.headers.update({"User-Agent": "aemet-meteo-local/0.1"})
mcp = FastMCP("aemet-meteo-local")


def _api(path: str):
    if not API_KEY:
        raise ValueError("Configura AEMET_API_KEY con tu clave de OpenData AEMET.")
    response = SESSION.get(f"{BASE}{path}", params={"api_key": API_KEY}, timeout=45)
    response.raise_for_status()
    payload = response.json()
    if isinstance(payload, dict) and payload.get("estado", 200) != 200:
        raise RuntimeError(f"AEMET respondió {payload.get('estado')}: {payload.get('descripcion', 'sin detalle')}")
    data_url = payload.get("datos") if isinstance(payload, dict) else None
    if not data_url:
        return payload
    data_response = SESSION.get(data_url, timeout=90)
    data_response.raise_for_status()
    try:
        return data_response.json()
    except ValueError:
        return data_response.text


def _date_path(value: date) -> str:
    return quote(value.strftime("%Y-%m-%dT00:00:00UTC"), safe="-:T")


def _daily(station: str, start: date, end: date):
    if end < start:
        raise ValueError("La fecha final debe ser igual o posterior a la inicial.")
    return _api("/api/valores/climatologicos/diarios/datos/fechaini/"
                f"{_date_path(start)}/fechafin/{_date_path(end)}/estacion/{quote(station.strip())}")


@mcp.tool()
def search_stations(query: str, limit: int = 20) -> str:
    """Busca estaciones del inventario climatológico por nombre, provincia o código IDEMA."""
    rows = _api("/api/valores/climatologicos/inventarioestaciones/todasestaciones")
    if not isinstance(rows, list):
        return json.dumps(rows, ensure_ascii=False)
    q = query.casefold().strip()
    matches = [r for r in rows if q in " ".join(str(v) for v in r.values()).casefold()]
    return json.dumps(matches[:max(1, min(limit, 100))], ensure_ascii=False)


@mcp.tool()
def get_recent_observations(station_id: str) -> str:
    """Obtiene las observaciones convencionales recientes para un código IDEMA."""
    result = _api(f"/api/observacion/convencional/datos/estacion/{quote(station_id.strip())}")
    return json.dumps(result, ensure_ascii=False)


@mcp.tool()
def get_daily_data(station_id: str, start_date: str, end_date: str) -> str:
    """Obtiene datos climatológicos diarios validados; fechas ISO YYYY-MM-DD."""
    start, end = date.fromisoformat(start_date), date.fromisoformat(end_date)
    if (end - start).days > 366:
        raise ValueError("Limita la consulta a un máximo de 367 días por llamada.")
    return json.dumps(_daily(station_id, start, end), ensure_ascii=False)


def _numeric_rows(rows):
    if not isinstance(rows, list):
        return {}
    keys = set().union(*(r.keys() for r in rows if isinstance(r, dict))) if rows else set()
    result = {}
    for key in keys:
        if key in {"fecha", "indicativo", "nombre", "provincia", "altitud"}:
            continue
        vals = []
        for row in rows:
            try:
                value = str(row.get(key, "")).replace(",", ".").strip()
                if value and value not in {"Ip", "P", "N", "null", "None"}:
                    vals.append(float(value))
            except (TypeError, ValueError):
                pass
        if vals:
            result[key] = {"media": round(mean(vals), 2), "n": len(vals)}
    return result


@mcp.tool()
def compare_periods(station_id: str, start_date: str, end_date: str, baseline_years: int = 5) -> str:
    """Compara los datos diarios del periodo con el mismo intervalo del año anterior y años previos.

    La media de referencia se calcula con los datos diarios disponibles de los mismos días
    de calendario, no es la normal climatológica oficial de AEMET.
    """
    start, end = date.fromisoformat(start_date), date.fromisoformat(end_date)
    if (end - start).days > 31:
        raise ValueError("Para limitar llamadas, compara intervalos de hasta 32 días.")
    years = max(2, min(int(baseline_years), 10))
    current = _daily(station_id, start, end)
    try:
        prev_start, prev_end = start.replace(year=start.year - 1), end.replace(year=end.year - 1)
    except ValueError:  # Feb 29
        prev_start, prev_end = start.replace(year=start.year - 1, day=28), end.replace(year=end.year - 1, day=28)
    previous = _daily(station_id, prev_start, prev_end)
    refs = []
    for offset in range(2, years + 2):
        try:
            a, b = start.replace(year=start.year - offset), end.replace(year=end.year - offset)
        except ValueError:
            a, b = start.replace(year=start.year - offset, day=28), end.replace(year=end.year - offset, day=28)
        try:
            rows = _daily(station_id, a, b)
            if isinstance(rows, list) and rows:
                refs.append({"year": a.year, "record_count": len(rows), "averages": _numeric_rows(rows)})
        except requests.HTTPError as exc:
            refs.append({"year": a.year, "unavailable": str(exc)})
    historical_means = {}
    variable_names = set().union(*(entry.get("averages", {}).keys() for entry in refs)) if refs else set()
    for variable in variable_names:
        yearly = [entry["averages"][variable]["media"] for entry in refs
                  if variable in entry.get("averages", {})]
        if yearly:
            historical_means[variable] = {"media_de_medias_anuales": round(mean(yearly), 2),
                                          "years_with_data": len(yearly)}
    result = {
        "station_id": station_id,
        "period": {"start": start.isoformat(), "end": end.isoformat()},
        "current": {"records": current, "averages": _numeric_rows(current)},
        "previous_year": {"year": prev_start.year, "records": previous, "averages": _numeric_rows(previous)},
        "historical_reference": {"years_requested": years, "years": refs, "averages": historical_means,
                                 "note": "Promedio de registros diarios disponibles para el intervalo de calendario; no es una normal climatológica oficial."},
    }
    return json.dumps(result, ensure_ascii=False)


if __name__ == "__main__":
    mcp.run(transport="stdio")
