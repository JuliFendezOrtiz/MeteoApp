# Local AEMET Weather

A local companion for querying AEMET OpenData from an Agent Plugins/MCP-compatible host over the `stdio` transport.

## Features
- Search the climatological station inventory by name, province, or IDEMA code.
- Retrieve recent conventional observations for a station.
- Retrieve validated daily climate data for a date range.
- Compare a selected period with the same period in the previous year and up to ten earlier years.
- Conversation guidance in `skills/aemet-weather/SKILL.md` for answering questions and explaining coverage and limitations.

## Requirement: AEMET API key
Request a free key from [AEMET OpenData](https://opendata.aemet.es/centrodedescargas/obtencionAPIKey). The server never prints the key; it sends it to the AEMET API as an authentication parameter.

In Windows PowerShell, define the key before starting the host:
```powershell
$env:AEMET_API_KEY = "YOUR_AEMET_KEY"
```

Install Python 3.10 or later. From the plugin directory:
```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python server.py
```
The last command starts the MCP server over `stdio`; do not expect a console interface when running it directly. In normal use, the host starts it.

## Connect to Codex
Add the `aemet-meteo-local` server from `mcp.json` to the client's local plugin/MCP configuration, keeping the `python` command, the `${PLUGIN_ROOT}/server.py` path, the working directory, and the `AEMET_API_KEY` environment variable. If the client does not expand `${AEMET_API_KEY}` in `mcp.json`, start Codex from a PowerShell session where it is already defined, or adjust the `env` field to the local configuration format supported by that client version. Keep the key out of the plugin files and version control.

On some hosts, `${PLUGIN_ROOT}` expansion depends on installing the plugin from its local marketplace. If configuring the server directly, replace that argument and `cwd` with the absolute path to this directory.

## Examples
- "Find AEMET stations in Zaragoza."
- "Show me recent observations from station 9434."
- "Compare daily rainfall in Madrid from October 1–15, 2025, with last year and the previous five years."

## Scope and interpretation
The comparison queries the daily climate-values endpoint for each annual interval. The reference summarizes available data for the same calendar dates; years without records may be unavailable. It is not labelled as an official AEMET climate normal. The inventory used is the climatological station inventory and may not exactly match all conventional observation stations.

Data and availability depend on AEMET, the station, and the validity of the API key. See the official [AEMET OpenData documentation](https://opendata.aemet.es/dist/index.html).

## Automatic historical data updates
The `.github/workflows/update-weather-markdown.yml` workflow runs daily using `scripts/update_weather_markdown.py` and updates the current month's summary for the five AEMET stations included in `históricos/`, using data published through the previous day. On the first day of each month, it updates the previous month. Existing file structure and historical data are preserved.

Configure the `AEMET_API_KEY` secret in the repository under **Settings → Secrets and variables → Actions**. The workflow uses this secret; never store the key in source code.

The scheduled run is set for 09:00 `Europe/Madrid` throughout the year, in both winter and summer time. Since GitHub Actions schedules cron jobs in UTC, the workflow has two triggers and only continues with the one that matches 09:00 local time. It can also be started manually from the **Actions** tab.

## Bilingual documentation
All new or updated documentation must be maintained in Spanish and English. See [BILINGUAL-DOCUMENTATION.md](BILINGUAL-DOCUMENTATION.md).
