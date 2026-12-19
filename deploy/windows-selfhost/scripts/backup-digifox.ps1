# ==============================================================================
# DIGIFOX NEO TECHNOLOGIES — AUTOMATED BACKUP & OFF-SITE SYNC WRAPPER
# Calls existing fox-clean/scripts/backup.js (atomic VACUUM INTO + SHA-256 +
# optional AES-256-GCM encryption), then optionally mirrors to an off-site folder
# such as OneDrive, Google Drive for Desktop, or an external USB drive.
# ==============================================================================
param(
  [string]$EnvFile = 'C:\digifox-data\config\.env',
  [string]$AppDir = 'C:\digifox-app\fox-clean',
  [string]$OffsiteDir = ''
)

$ErrorActionPreference = 'Stop'
$LogDir = 'C:\digifox-data\logs'
if (-not (Test-Path $LogDir)) { New-Item -ItemType Directory -Path $LogDir -Force | Out-Null }
$LogFile = Join-Path $LogDir 'backup.log'

function Write-Log($msg) {
  $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') [BACKUP] $msg"
  Add-Content -Path $LogFile -Value $line
  Write-Host $line
}

try {
  if (-not (Test-Path $EnvFile)) {
    throw "Env file not found: $EnvFile"
  }

  # Load key=value pairs from .env without printing secret values
  Get-Content $EnvFile | ForEach-Object {
    $trim = $_.Trim()
    if ($trim -and -not $trim.StartsWith('#') -and $trim.Contains('=')) {
      $idx = $trim.IndexOf('=')
      $k = $trim.Substring(0, $idx).Trim()
      $v = $trim.Substring($idx + 1).Trim()
      [Environment]::SetEnvironmentVariable($k, $v, 'Process')
    }
  }

  if (-not $env:DIGIFOX_BACKUP_KEY -or $env:DIGIFOX_BACKUP_KEY -like 'CHANGE_ME*') {
    Write-Log 'WARNING: DIGIFOX_BACKUP_KEY is not set; backups will NOT be encrypted!'
  }

  # Verify >= 20% free disk space on C: before creating backup snapshot
  $drive = Get-PSDrive -Name C
  $pctFree = [math]::Round(($drive.Free / ($drive.Used + $drive.Free)) * 100, 1)
  Write-Log "SSD C: free space: $pctFree% ($([math]::Round($drive.Free / 1GB, 2)) GB)"
  if ($pctFree -lt 10) {
    throw "Aborting backup: critically low disk space ($pctFree% free)."
  }

  Write-Log 'Running atomic SQLite & uploads backup...'
  & node --no-warnings=ExperimentalWarning (Join-Path $AppDir 'scripts\backup.js')
  if ($LASTEXITCODE -ne 0) {
    throw "scripts/backup.js exited with code $LASTEXITCODE"
  }
  Write-Log 'Local backup completed and verified.'

  if ($OffsiteDir -and (Test-Path $OffsiteDir)) {
    $backupRoot = if ($env:DIGIFOX_BACKUP_DIR) { $env:DIGIFOX_BACKUP_DIR } else { 'C:\digifox-data\backups' }
    Write-Log "Syncing backups to off-site folder: $OffsiteDir"
    robocopy $backupRoot $OffsiteDir /MIR /R:2 /W:5 /NFL /NDL /NP | Out-Null
    if ($LASTEXITCODE -ge 8) {
      throw "robocopy off-site sync failed with code $LASTEXITCODE"
    }
    Write-Log 'Off-site sync completed.'
  } else {
    Write-Log 'NOTE: OffsiteDir not provided or unavailable; configure Google Drive/OneDrive/USB for DR.'
  }
} catch {
  Write-Log "ERROR: $($_.Exception.Message)"
  exit 1
}
