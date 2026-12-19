# ==============================================================================
# DIGIFOX NEO TECHNOLOGIES — LIGHTWEIGHT HEALTH, DISK & RESOURCE MONITOR
# Run every 5 minutes via Windows Task Scheduler.
# Checks: /health, /ready, cloudflared service, internet reachability, SSD free
# space (< 20% warning), CPU/RAM usage, and rotates monitor logs.
# ==============================================================================
$ErrorActionPreference = 'Continue'

$LogDir = 'C:\digifox-data\logs'
if (-not (Test-Path $LogDir)) { New-Item -ItemType Directory -Path $LogDir -Force | Out-Null }
$LogFile = Join-Path $LogDir 'health-monitor.log'

# Simple 5 MB log rotation
if ((Test-Path $LogFile) -and ((Get-Item $LogFile).Length -gt 5MB)) {
  Move-Item -Path $LogFile -Destination "$LogFile.1" -Force
}

function Write-Log($level, $msg) {
  $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') [$level] $msg"
  Add-Content -Path $LogFile -Value $line
  Write-Host $line
}

# 1. Local API health & readiness
$apiOk = $false
try {
  $h = Invoke-WebRequest -Uri 'http://127.0.0.1:8080/api/v1/health' -UseBasicParsing -TimeoutSec 5
  $r = Invoke-WebRequest -Uri 'http://127.0.0.1:8080/api/v1/ready' -UseBasicParsing -TimeoutSec 5
  if ($h.StatusCode -eq 200 -and $r.StatusCode -eq 200) {
    $apiOk = $true
    Write-Log 'OK' 'API /health and /ready returned 200.'
  } else {
    Write-Log 'WARN' "Unexpected status: health=$($h.StatusCode), ready=$($r.StatusCode)"
  }
} catch {
  Write-Log 'ERROR' "API unreachable: $($_.Exception.Message)"
}

# 2. Check cloudflared service
$cfSvc = Get-Service -Name 'cloudflared' -ErrorAction SilentlyContinue
if ($cfSvc) {
  if ($cfSvc.Status -eq 'Running') {
    Write-Log 'OK' 'cloudflared service is Running.'
  } else {
    Write-Log 'WARN' "cloudflared service status: $($cfSvc.Status)"
  }
}

# 3. Real internet reachability (do not assume Wi-Fi connected == internet up)
$netOk = Test-NetConnection -ComputerName '1.1.1.1' -Port 443 -InformationLevel Quiet -WarningAction SilentlyContinue
if (-not $netOk) {
  Write-Log 'WARN' 'Internet unreachable (1.1.1.1:443 failed) — check Airtel broadband or switch to mobile hotspot.'
} else {
  Write-Log 'OK' 'Outbound internet connectivity verified.'
}

# 4. SSD free space (< 20% alert for WD Green 240 GB SSD)
$drive = Get-PSDrive -Name C
$pctFree = [math]::Round(($drive.Free / ($drive.Used + $drive.Free)) * 100, 1)
$freeGb = [math]::Round($drive.Free / 1GB, 2)
if ($pctFree -lt 20) {
  Write-Log 'WARN' "Low SSD space: $pctFree% free ($freeGb GB)"
} else {
  Write-Log 'OK' "SSD C: free space: $pctFree% ($freeGb GB)"
}

# 5. RAM & CPU snapshot
$os = Get-CimInstance -ClassName Win32_OperatingSystem
$ramUsedPct = [math]::Round((($os.TotalVisibleMemorySize - $os.FreePhysicalMemory) / $os.TotalVisibleMemorySize) * 100, 1)
$cpuLoad = (Get-CimInstance -ClassName Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average
Write-Log 'INFO' "CPU=${cpuLoad}% RAM=${ramUsedPct}%"

if (-not $apiOk) { exit 1 }
exit 0
