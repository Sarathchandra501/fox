# ==============================================================================
# DIGIFOX NEO TECHNOLOGIES — GRACEFUL SHUTDOWN SCRIPT (e.g. 11:00 PM IST)
# Stops cloudflared first so no new requests enter, then stops digifox-api cleanly.
# ==============================================================================
$ErrorActionPreference = 'Stop'

$LogDir = 'C:\digifox-data\logs'
if (-not (Test-Path $LogDir)) { New-Item -ItemType Directory -Path $LogDir -Force | Out-Null }
$LogFile = Join-Path $LogDir 'lifecycle.log'

function Write-Log($msg) {
  $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') [STOP] $msg"
  Add-Content -Path $LogFile -Value $line
  Write-Host $line
}

try {
  if (Get-Service -Name 'cloudflared' -ErrorAction SilentlyContinue) {
    Write-Log 'Stopping cloudflared service...'
    Stop-Service -Name 'cloudflared' -ErrorAction SilentlyContinue
  }

  if (Get-Service -Name 'digifox-api' -ErrorAction SilentlyContinue) {
    Write-Log 'Stopping digifox-api service gracefully...'
    Stop-Service -Name 'digifox-api' -ErrorAction Stop
    Write-Log 'digifox-api stopped cleanly.'
  }
} catch {
  Write-Log "ERROR: $($_.Exception.Message)"
  exit 1
}
