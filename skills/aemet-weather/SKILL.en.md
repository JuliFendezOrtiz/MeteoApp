---
name: aemet-weather
description: Use this plugin when the user asks about weather observations from an AEMET station, historical daily data, or comparisons with the previous year and reference years.
---

# AEMET weather queries

Reply in the user's language. Identify the station by name, province, or AEMET code (IDEMA). If the code is not unambiguous, use `search_stations` and ask which station they mean; never silently choose a nearby station.

For recent observations, use `get_recent_observations`. For past periods, use `get_daily_data`. To compare a period, use `compare_periods`; explain the comparison year, the number of reference years, and any missing data. Summarize temperatures, precipitation, and the variables available in the records without inventing values.

The server-calculated average is the average of daily observations available for the same calendar interval in the queried reference years. Do not call it an official AEMET climate normal. State coverage and the number of records when available. If AEMET returns no data for a year, explain that limitation.

Ask for specific dates when they are missing. Never expose the AEMET API key in responses.
