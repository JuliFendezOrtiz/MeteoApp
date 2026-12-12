param(
    [int]$DesdeAnio = 2026,
    [int]$HastaAnio = 1975,
    [int]$DesdeMes = 11,
    [int]$HastaMes = 1,
    [switch]$SinPausa
)

$ErrorActionPreference = 'Stop'
$stationId = '1475X'
$workspace = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$markdownPath = Join-Path $PSScriptRoot '1475X-santiago-de-compostela.md'
$envPath = Join-Path $workspace '.env'

$envLine = Get-Content -LiteralPath $envPath | Where-Object { $_ -match '^\s*AEMET_API_KEY\s*=' } | Select-Object -First 1
if (-not $envLine) { throw 'No se encontró AEMET_API_KEY en el archivo .env del proyecto.' }
$apiKey = ($envLine -replace '^\s*AEMET_API_KEY\s*=\s*', '').Trim('"').Trim("'")
if (-not $apiKey) { throw 'AEMET_API_KEY está vacío.' }

if (-not (Test-Path -LiteralPath $markdownPath)) {
    @'
# Histórico meteorológico — Santiago de Compostela (AEMET 1475X)

- Estación: Santiago de Compostela (indicativo AEMET `1475X`, 240 m).
- Fuente: [AEMET OpenData — valores climatológicos diarios](https://opendata.aemet.es/dist/).
- Periodo previsto: enero de 1975–noviembre de 2026, en orden descendente.
- Método: una consulta AEMET por mes. Las temperaturas medias son medias aritméticas de los valores diarios disponibles; las temperaturas absolutas son el mayor valor diario de máxima y el menor valor diario de mínima de cada mes. La precipitación es la suma mensual de los valores diarios numéricos. `Ip` (precipitación inapreciable) se informa aparte y no se suma como milímetros.
- Cobertura: `TM/Tm/Tmed/P` indica el número de valores diarios disponibles para temperatura máxima, mínima, media y precipitación, respectivamente; se muestra junto a los días naturales del mes.
- Los meses sin datos se conservarán como tales; no se interpolan ni se rellenan.

| Mes | Días del mes | Días válidos TM/Tm/Tmed/P | Tª máxima media (°C) | Tª mínima media (°C) | Tª media (°C) | Tª máxima absoluta (°C) | Tª mínima absoluta (°C) | Precipitación (mm) | Trazas `Ip` |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
'@ | Set-Content -LiteralPath $markdownPath -Encoding utf8
}

function Convert-ToNumber($value) {
    if ($null -eq $value) { return $null }
    $text = ([string]$value).Trim().Replace(',', '.')
    if (-not $text -or $text -in @('P', 'N', 'null', 'None', '-')) { return $null }
    $number = 0.0
    if ([double]::TryParse($text, [Globalization.NumberStyles]::Float, [Globalization.CultureInfo]::InvariantCulture, [ref]$number)) { return $number }
    return $null
}

function Get-AemetMonth([datetime]$start, [datetime]$end) {
    $startPath = [uri]::EscapeDataString($start.ToString('yyyy-MM-dd') + 'T00:00:00UTC')
    $endPath = [uri]::EscapeDataString($end.ToString('yyyy-MM-dd') + 'T00:00:00UTC')
    $uri = "https://opendata.aemet.es/opendata/api/valores/climatologicos/diarios/datos/fechaini/$startPath/fechafin/$endPath/estacion/$stationId`?api_key=$([uri]::EscapeDataString($apiKey))"
    $meta = Invoke-RestMethod -Uri $uri -TimeoutSec 60
    if ($meta.estado -ne 200) { throw "AEMET respondió $($meta.estado): $($meta.descripcion)" }
    if (-not $meta.datos) { return @() }
    $records = Invoke-RestMethod -Uri $meta.datos -TimeoutSec 90
    return @($records)
}

function Format-Mean($values) {
    if (-not $values -or $values.Count -eq 0) { return '—' }
    return ([string]::Format([Globalization.CultureInfo]::InvariantCulture, '{0:F1}', (($values | Measure-Object -Average).Average)))
}

function Format-Extreme($values, [ValidateSet('Maximum', 'Minimum')][string]$kind) {
    if (-not $values -or $values.Count -eq 0) { return '—' }
    $extreme = if ($kind -eq 'Maximum') { ($values | Measure-Object -Maximum).Maximum } else { ($values | Measure-Object -Minimum).Minimum }
    return ([string]::Format([Globalization.CultureInfo]::InvariantCulture, '{0:F1}', $extreme))
}

$completed = @{}
foreach ($line in Get-Content -LiteralPath $markdownPath -Encoding utf8) {
    if ($line -match '^\|\s*(\d{4}-\d{2})\s*\|') { $completed[$Matches[1]] = $true }
}

$cursor = [datetime]::new($DesdeAnio, $DesdeMes, 1)
$endCursor = [datetime]::new($HastaAnio, $HastaMes, 1)
$requestCount = 0
while ($cursor -ge $endCursor) {
    $monthKey = $cursor.ToString('yyyy-MM')
    if ($completed.ContainsKey($monthKey)) {
        $cursor = $cursor.AddMonths(-1)
        continue
    }

    $monthEnd = $cursor.AddMonths(1).AddDays(-1)
    $records = $null
    $attempt = 0
    while ($null -eq $records) {
        try {
            $records = @(Get-AemetMonth $cursor $monthEnd)
        } catch {
            $errorPayload = $null
            try { $errorPayload = $_.ErrorDetails.Message | ConvertFrom-Json } catch { }
            if ($_.Exception.Message -match 'AEMET respondió 404: No hay datos') {
                $records = @()
                Write-Output "$monthKey sin datos publicados por AEMET."
                break
            }
            $attempt++
            if ($attempt -ge 5) { throw "No se pudo completar $monthKey tras $attempt intentos: $($_.Exception.Message)" }
            Write-Output "AEMET no completó $monthKey; reintento $attempt dentro de 60 s."
            Start-Sleep -Seconds 60
        }
    }
    $requestCount++

    $tmax = @($records | ForEach-Object { Convert-ToNumber $_.tmax } | Where-Object { $null -ne $_ })
    $tmin = @($records | ForEach-Object { Convert-ToNumber $_.tmin } | Where-Object { $null -ne $_ })
    $tmed = @($records | ForEach-Object { Convert-ToNumber $_.tmed } | Where-Object { $null -ne $_ })
    $precip = @($records | ForEach-Object { Convert-ToNumber $_.prec } | Where-Object { $null -ne $_ })
    $traces = @($records | Where-Object { ([string]$_.prec).Trim() -eq 'Ip' }).Count
    $rainTotal = if ($precip.Count) { [string]::Format([Globalization.CultureInfo]::InvariantCulture, '{0:F1}', (($precip | Measure-Object -Sum).Sum)) } else { '—' }
    $valid = "$($tmax.Count)/$($tmin.Count)/$($tmed.Count)/$($precip.Count)"
    $row = "| $monthKey | $($monthEnd.Day) | $valid | $(Format-Mean $tmax) | $(Format-Mean $tmin) | $(Format-Mean $tmed) | $(Format-Extreme $tmax Maximum) | $(Format-Extreme $tmin Minimum) | $rainTotal | $traces |"
    $completed[$monthKey] = $true

    $content = @(Get-Content -LiteralPath $markdownPath -Encoding utf8)
    $headerEnd = 0
    for ($i = 0; $i -lt $content.Count; $i++) {
        if ($content[$i] -match '^\|---') { $headerEnd = $i + 1; break }
    }
    $rows = @($content | Where-Object { $_ -match '^\|\s*\d{4}-\d{2}\s*\|' }) + $row
    $sortedRows = @($rows | Sort-Object { if ($_ -match '^\|\s*(\d{4}-\d{2})') { $Matches[1] } else { '' } } -Descending)
    $prefix = @($content | Select-Object -First $headerEnd)
    @($prefix + $sortedRows) | Set-Content -LiteralPath $markdownPath -Encoding utf8
    Write-Output "$monthKey completado: $($records.Count) registros; válidos TM/Tm/Tmed/P $valid."

    $cursor = $cursor.AddMonths(-1)
    if (-not $SinPausa -and $cursor -ge $endCursor) { Start-Sleep -Milliseconds 2500 }
}

Write-Output "Histórico completo: $($completed.Count) meses en $markdownPath"
