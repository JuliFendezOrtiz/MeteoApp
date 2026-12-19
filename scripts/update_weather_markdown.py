#!/usr/bin/env python3
"""Actualiza los resúmenes meteorológicos mensuales de AEMET en históricos/."""

from __future__ import annotations

import calendar
import os
import re
import sys
import time
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import requests

ROOT = Path(__file__).resolve().parents[1]
HISTORY_DIR = ROOT / "históricos"
AEMET_API_KEY = os.getenv("AEMET_API_KEY", "").strip()
BASE_URL = "https://opendata.aemet.es/opendata/api/valores/climatologicos/diarios/datos"
REQUEST_TIMEOUT = (20, 90)
MAX_ATTEMPTS = 5

STATIONS = {
    "1475X": ("1475X-santiago-de-compostela", "1475X-santiago-de-compostela.md", "Santiago de Compostela"),
    "3129": ("3129-madrid-barajas", "3129-madrid-barajas.md", "Madrid/Barajas"),
    "4410X": ("4410X-merida", "4410X-merida.md", "Mérida"),
    "5530E": ("5530E-granada-aeropuerto", "5530E-granada-aeropuerto.md", "Granada Aeropuerto"),
    "7178I": ("7178I-murcia", "7178I-murcia.md", "Murcia"),
}
ROW_RE = re.compile(r"^\|\s*(\d{4}-\d{2})\s*\|")
NUMBER_RE = re.compile(r"^-?\d+(?:[.,]\d+)?$")


def request_json(url: str, *, params: dict[str, str] | None = None) -> Any:
    """GET JSON with bounded retries for transient AEMET/network failures."""
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            response = requests.get(url, params=params, timeout=REQUEST_TIMEOUT)
            if response.status_code == 404:
                # AEMET uses 404 when no climatological data are available.
                try:
                    detail = response.json()
                except ValueError:
                    detail = {}
                description = str(detail.get("descripcion", ""))
                if "No hay datos" in description:
                    return None
            response.raise_for_status()
            payload = response.json()
            if isinstance(payload, dict) and payload.get("estado") not in (None, 200):
                raise RuntimeError(
                    f"AEMET respondió {payload.get('estado')}: {payload.get('descripcion', '')}"
                )
            return payload
        except (requests.RequestException, ValueError, RuntimeError) as exc:
            if attempt == MAX_ATTEMPTS:
                raise RuntimeError(f"No se pudo consultar AEMET tras {attempt} intentos: {exc}") from exc
            wait = min(15 * attempt, 60)
            print(f"Consulta fallida ({attempt}/{MAX_ATTEMPTS}): {exc}. Reintento en {wait}s.")
            time.sleep(wait)
    raise AssertionError("Bucle de reintentos finalizado inesperadamente")


def fetch_period(station_id: str, period_start: date, period_end: date) -> list[dict[str, Any]] | None:
    start = datetime.combine(period_start, datetime.min.time(), tzinfo=timezone.utc)
    end = datetime.combine(period_end, datetime.min.time(), tzinfo=timezone.utc)
    url = (
        f"{BASE_URL}/fechaini/{start:%Y-%m-%dT%H:%M:%SUTC}"
        f"/fechafin/{end:%Y-%m-%dT%H:%M:%SUTC}/estacion/{station_id}"
    )
    metadata = request_json(url, params={"api_key": AEMET_API_KEY})
    if metadata is None:
        return None
    if not isinstance(metadata, dict) or not metadata.get("datos"):
        raise RuntimeError(f"Respuesta de metadatos inesperada para {station_id}: {metadata!r}")
    records = request_json(str(metadata["datos"]))
    if records is None:
        return None
    if not isinstance(records, list):
        raise RuntimeError(f"Los datos de {station_id} no tienen el formato de lista esperado")
    return records


def number(value: Any) -> float | None:
    if value is None:
        return None
    text = str(value).strip().replace(",", ".")
    if not NUMBER_RE.fullmatch(text):
        return None
    return float(text)


def format_mean(values: list[float]) -> str:
    return f"{sum(values) / len(values):.1f}" if values else "—"


def format_extreme(values: list[float], *, maximum: bool) -> str:
    if not values:
        return "—"
    return f"{(max(values) if maximum else min(values)):.1f}"


def build_row(month_start: date, records: list[dict[str, Any]]) -> str:
    month_end_day = calendar.monthrange(month_start.year, month_start.month)[1]
    tmax = [v for record in records if (v := number(record.get("tmax"))) is not None]
    tmin = [v for record in records if (v := number(record.get("tmin"))) is not None]
    tmed = [v for record in records if (v := number(record.get("tmed"))) is not None]
    precipitation = [v for record in records if (v := number(record.get("prec"))) is not None]
    traces = sum(str(record.get("prec", "")).strip() == "Ip" for record in records)
    rain_total = f"{sum(precipitation):.1f}" if precipitation else "—"
    valid = f"{len(tmax)}/{len(tmin)}/{len(tmed)}/{len(precipitation)}"
    month_key = month_start.strftime("%Y-%m")
    return (
        f"| {month_key} | {month_end_day} | {valid} | {format_mean(tmax)} | "
        f"{format_mean(tmin)} | {format_mean(tmed)} | {format_extreme(tmax, maximum=True)} | "
        f"{format_extreme(tmin, maximum=False)} | {rain_total} | {traces} |"
    )


def update_markdown(path: Path, month_key: str, row: str) -> bool:
    """Replace the target month row, preserving all other Markdown content."""
    content = path.read_text(encoding="utf-8-sig").splitlines()
    replaced = False
    output: list[str] = []
    for line in content:
        match = ROW_RE.match(line)
        if match and match.group(1) == month_key:
            if not replaced:
                output.append(row)
                replaced = True
            # Drop duplicate month rows if an old file contains any.
        else:
            output.append(line)

    if not replaced:
        separator_index = next(
            (index for index, line in enumerate(output) if line.startswith("|---")),
            None,
        )
        if separator_index is None:
            raise RuntimeError(f"No se encontró la cabecera de la tabla Markdown en {path}")
        output.insert(separator_index + 1, row)

    header = output[:]
    header_end = next(
        (index + 1 for index, line in enumerate(header) if line.startswith("|---")),
        None,
    )
    if header_end is None:
        raise RuntimeError(f"No se encontró el separador de tabla en {path}")
    prefix, rows = header[:header_end], header[header_end:]
    rows = [line for line in rows if ROW_RE.match(line)]
    rows.sort(key=lambda line: ROW_RE.match(line).group(1), reverse=True)  # type: ignore[union-attr]
    result = "\n".join(prefix + rows) + "\n"
    old = path.read_text(encoding="utf-8-sig")
    if old.lstrip("\ufeff").replace("\r\n", "\n").replace("\r", "\n") == result:
        return False
    path.write_text(result, encoding="utf-8")
    return True


def update_period(today: date) -> tuple[date, date]:
    """Return the current month through yesterday, or the previous month on day one."""
    period_end = today - timedelta(days=1)
    if period_end.month == today.month:
        return today.replace(day=1), period_end
    previous_month_end = period_end
    return previous_month_end.replace(day=1), previous_month_end


def main() -> int:
    if not AEMET_API_KEY:
        print("ERROR: falta la variable de entorno AEMET_API_KEY.", file=sys.stderr)
        return 2

    # Use the Spain local date, never the incomplete current day. The latest
    # published observations are not guaranteed to be available immediately.
    from zoneinfo import ZoneInfo

    local_today = datetime.now(ZoneInfo("Europe/Madrid")).date()
    target_month, period_end = update_period(local_today)
    month_key = target_month.strftime("%Y-%m")
    changed_files: list[str] = []

    for station_id, (directory, filename, station_name) in STATIONS.items():
        markdown_path = HISTORY_DIR / directory / filename
        if not markdown_path.is_file():
            raise FileNotFoundError(f"No existe el Markdown esperado: {markdown_path}")

        records = fetch_period(station_id, target_month, period_end)
        if records is None:
            print(
                f"{station_name} ({station_id}): AEMET todavía no publica datos para "
                f"{month_key} hasta {period_end:%Y-%m-%d}; se conserva el fichero."
            )
            continue

        row = build_row(target_month, records)
        if update_markdown(markdown_path, month_key, row):
            changed_files.append(str(markdown_path.relative_to(ROOT)))
            print(
                f"{station_name} ({station_id}): {month_key} actualizado hasta "
                f"{period_end:%Y-%m-%d}, con {len(records)} registros."
            )
        else:
            print(f"{station_name} ({station_id}): {month_key} ya estaba actualizado hasta {period_end:%Y-%m-%d}.")

    print(f"Proceso finalizado. Ficheros modificados: {len(changed_files)}.")
    for filename in changed_files:
        print(f" - {filename}")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(f"ERROR: {error}", file=sys.stderr)
        raise
