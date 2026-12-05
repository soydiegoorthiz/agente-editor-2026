# Instala el Agente Editor 2026 y sus skills en Claude Code (Windows).
# Uso:  powershell -ExecutionPolicy Bypass -File .\instalar.ps1
$ErrorActionPreference = 'Stop'
$raiz = $PSScriptRoot
$claude = Join-Path $env:USERPROFILE '.claude'

New-Item -ItemType Directory -Force (Join-Path $claude 'agents'), (Join-Path $claude 'skills') | Out-Null
Copy-Item (Join-Path $raiz 'agents\*.md') (Join-Path $claude 'agents') -Force
Get-ChildItem (Join-Path $raiz 'skills') -Directory | ForEach-Object {
    Copy-Item $_.FullName (Join-Path $claude 'skills') -Recurse -Force
    Write-Host "Skill instalada: $($_.Name)"
}
Write-Host ''
Write-Host 'Listo. Falta (una sola vez):'
Write-Host '  1. cd ~\.claude\skills\editar-reels-claude\scripts ; npm install'
Write-Host '  2. cd ~\.claude\skills\estilo-pixel ; npm install'
Write-Host '  3. Modelo de recorte: python ~\.claude\skills\estilo-pixel\reel\scripts\descargar_modelo.py'
Write-Host '  4. Herramientas de voz: ver herramientas\limpiar-voz\README.md'
