# ==============================================================================
# DIGIFOX NEO TECHNOLOGIES — SCHEDULED STARTUP SCRIPT (e.g. 09:00 AM IST)
# Starts the digifox-api and cloudflared Windows services and verifies health.
# ==============================================================================
$ErrorActionPreference = 'Stop'

$LogDir = 'C:\digifox-data\logs'
if (-not (Test-Path $LogDir)) { New-Item -ItemType Directory -Path $LogDir -Force | Out-Null }
$LogFile = Join-Path $LogDir 'lifecycle.log'

function Write-Log($msg) {
  $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') [START] $msg"
  Add-Content -Path $LogFile -Value $line
  Write-Host $line
}

try {
  Write-Log 'Starting digifox-api service...'
  Start-Service -Name 'digifox-api' -ErrorAction Stop

  $ready = $false
  for ($i = 1; $i -le 15; $i++) {
    try {
      $resp = Invoke-WebRequest -Uri 'http://127.0.0.1:8080/api/v1/ready' -UseBasicParsing -TimeoutSec 3
      if ($resp.StatusCode -eq 200) { $ready = $true; break }
    } catch {}
    Start-Sleep -Seconds 2
  }

  if (-not $ready) {
    Write-Log 'WARNING: Backend did not report /ready within 30s.'
    exit 1
  }
  Write-Log 'Backend is READY on 127.0.0.1:8080.'

  if (Get-Service -Name 'cloudflared' -ErrorAction SilentlyContinue) {
    Write-Log 'Starting cloudflared service...'
    Start-Service -Name 'cloudflared' -ErrorAction Stop
    Write-Log 'cloudflared service started.'
  } else {
    Write-Log 'cloudflared service not installed yet; skipping.'
  }
} catch {
  Write-Log "ERROR: $($_.Exception.Message)"
  exit 1
}
