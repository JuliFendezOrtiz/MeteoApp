$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$historyRoot = Join-Path $projectRoot 'históricos'
$outputPath = Join-Path $PSScriptRoot 'data.js'
$definitions = @(
    @{ Folder = '1475X-santiago-de-compostela'; Id = '1475X'; Name = 'Santiago de Compostela'; Color = '#65d6c3' },
    @{ Folder = '3129-madrid-barajas'; Id = '3129'; Name = 'Madrid-Barajas'; Color = '#8c9eff' },
    @{ Folder = '4410X-merida'; Id = '4410X'; Name = 'Mérida'; Color = '#ffad66' },
    @{ Folder = '5530E-granada-aeropuerto'; Id = '5530E'; Name = 'Granada Aeropuerto'; Color = '#e695ff' },
    @{ Folder = '7178I-murcia'; Id = '7178I'; Name = 'Murcia'; Color = '#f07178' }
)

function Convert-ToNumber($value) {
    if ($null -eq $value -or $value -eq '—' -or $value -eq '') { return $null }
    return [double]::Parse($value, [Globalization.CultureInfo]::InvariantCulture)
}

$stations = [System.Collections.Generic.List[object]]::new()
foreach ($definition in $definitions) {
    $markdownPath = Join-Path (Join-Path $historyRoot $definition.Folder) ($definition.Folder + '.md')
    if (-not (Test-Path -LiteralPath $markdownPath)) { throw "No se encontró el histórico $markdownPath" }

    $rows = [System.Collections.Generic.List[object]]::new()
    foreach ($line in Get-Content -LiteralPath $markdownPath -Encoding utf8) {
        if ($line -notmatch '^\|\s*\d{4}-\d{2}\s*\|') { continue }
        $columns = @($line.Trim('|').Split('|') | ForEach-Object { $_.Trim() })
        $coverage = @($columns[2].Split('/') | ForEach-Object { [int]$_ })
        $rows.Add([ordered]@{
            month = $columns[0]
            days = [int]$columns[1]
            coverage = $coverage
            tmaxMean = Convert-ToNumber $columns[3]
            tminMean = Convert-ToNumber $columns[4]
            tmean = Convert-ToNumber $columns[5]
            tmaxAbs = Convert-ToNumber $columns[6]
            tminAbs = Convert-ToNumber $columns[7]
            precip = Convert-ToNumber $columns[8]
            ip = [int]$columns[9]
        })
    }
    $stations.Add([ordered]@{ id = $definition.Id; name = $definition.Name; color = $definition.Color; rows = @($rows) })
}

$json = ConvertTo-Json -InputObject @($stations) -Depth 10 -Compress
Set-Content -LiteralPath $outputPath -Value ("window.HISTORICO_DATA = $json;" + [Environment]::NewLine) -Encoding utf8
Write-Output "Datos locales actualizados en $outputPath"

