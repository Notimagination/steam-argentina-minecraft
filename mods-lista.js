// generado con actualizar-lista.bat. Esto ya no se usa, Fue reemplazado por el actualizador
// propio de GitHub, pero sin embargo puede usarse como una opción alternativa
const MODS_FECHA = "2026-12-23"; // dia en q se corrio el script
const MODS_ZIP = [
  "cobblemonintegrations-fabric-1.21.1-1.1.8.jar",
  "gravestones-1.4.3+1.21+A.jar",
  "lootr-fabric-1.21.1-1.11.38.128.jar",
  "lootrmon-fabric-1.21.1-0.0.0.3.jar",
  "pneumonocore-1.3.1+1.21+A.jar",
  "spawnnotification-fabric-1.8.4-2.3.0.jar"
];

// actualizar-lista.bat

// @echo off
// rem doble click pa actualizar la lista de mods (usa powershell, ya viene con windows)
// powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0actualizar-lista.ps1"
// echo.
// pause


// actualizar-lista.ps1

// # lee mods.zip y arma mods-lista.js (la lista q usa el comprobador de la web)
// # se usa con el actualizar-lista.bat, no hace falta abrir esto

// Add-Type -AssemblyName System.IO.Compression.FileSystem

// $aca = Split-Path -Parent $MyInvocation.MyCommand.Path
// $zip = Join-Path $aca "mods.zip"

// if (-not (Test-Path $zip)) {
   // Write-Host "no encuentro mods.zip en esta carpeta"
   // exit 1
// }

// # solo los .jar, sin las carpetas
// $z = [System.IO.Compression.ZipFile]::OpenRead($zip)
// try {
    // $mods = @($z.Entries | Where-Object { $_.Name -like "*.jar" } | ForEach-Object { $_.Name } | Sort-Object)
// } finally {
   // $z.Dispose()
// }

// $fecha = Get-Date -Format "yyyy-MM-dd"
// $items = ($mods | ForEach-Object { '  "' + $_.Replace('\', '\\').Replace('"', '\"') + '"' }) -join ",`n"

// $js = '// generado con actualizar-lista.bat, no tocar a mano' + "`n"
// $js += 'const MODS_FECHA = "' + $fecha + '"; // dia en q se corrio el script' + "`n"
// $js += 'const MODS_ZIP = [' + "`n" + $items + "`n" + '];' + "`n"

// # utf8 sin BOM
// [System.IO.File]::WriteAllText((Join-Path $aca "mods-lista.js"), $js, (New-Object System.Text.UTF8Encoding($false)))

// Write-Host ("listo, " + $mods.Count + " mods")
