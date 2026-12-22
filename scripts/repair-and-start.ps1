[CmdletBinding()]
param([string]$ProjectRoot = (Split-Path -Parent $PSScriptRoot))

$ErrorActionPreference = "Stop"
$ProjectRoot = [IO.Path]::GetFullPath($ProjectRoot)
$Backend = Join-Path $ProjectRoot "backend"
$Frontend = Join-Path $ProjectRoot "frontend"
$Venv = Join-Path $Backend ".venv"
$Python = Join-Path $Venv "Scripts\python.exe"
$EnvFile = Join-Path $Backend ".env"
$Logs = Join-Path $ProjectRoot "logs"

function Assert-ExitCode([string]$Task) {
  if ($LASTEXITCODE -ne 0) { throw "$Task failed (exit code $LASTEXITCODE). Review the output above. Source files were not automatically rewritten." }
}

Write-Host ""
Write-Host "AEGIS 3.0 - SAFE REPAIR, VERIFY AND START" -ForegroundColor Cyan
Write-Host "Project: $ProjectRoot"

foreach ($path in @((Join-Path $Backend "app\main.py"), (Join-Path $Backend "requirements.txt"), (Join-Path $Frontend "package.json"), (Join-Path $Frontend "package-lock.json"), (Join-Path $ProjectRoot "scripts\start-aegis-local.ps1"))) {
  if (-not (Test-Path $path)) { throw "Required project file is missing: $path" }
}
foreach ($tool in @("py", "node", "npm", "git")) {
  if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { throw "$tool is not installed or not available in PATH. Install it, reopen PowerShell, and rerun." }
}

New-Item -ItemType Directory -Path $Logs -Force | Out-Null

if (-not (Test-Path $Python)) {
  Write-Host "Creating Python virtual environment..." -ForegroundColor Yellow
  py -3 -m venv $Venv
  Assert-ExitCode "Python virtual environment creation"
}
if (-not (Test-Path $Python)) { throw "Python 3 virtual environment was not created." }

Write-Host "Installing backend dependencies..." -ForegroundColor Yellow
& $Python -m pip install -r (Join-Path $Backend "requirements.txt")
Assert-ExitCode "Backend dependency installation"

Write-Host "Checking Node.js architecture and available heap configuration..." -ForegroundColor Yellow
$nodeInfo = node -p "'version=' + process.version + '; arch=' + process.arch + '; heapLimitMB=' + Math.round(require('v8').getHeapStatistics().heap_size_limit / 1024 / 1024)"
Assert-ExitCode "Node.js diagnostic"
Write-Host $nodeInfo

# Windows reported less than 1 GB free physical memory and less than 0.4 GB
# free commit at the last failed run. Do not launch npm until the system has room.
$osMemory = Get-CimInstance Win32_OperatingSystem
$freeCommitMB = [math]::Round($osMemory.FreeVirtualMemory / 1024, 0)
$freeRamMB = [math]::Round($osMemory.FreePhysicalMemory / 1024, 0)
Write-Host "Available RAM: $freeRamMB MB; available commit: $freeCommitMB MB"
if ($freeCommitMB -lt 3072) {
  throw "Windows has only $freeCommitMB MB free commit. Enable/increase the Windows page file to at least 12 GB, restart Windows, close memory-heavy apps, and rerun. npm was not started."
}

# Keep npm temporary files and cache on the project drive, not the nearly-full C: drive.
$NpmWork = Join-Path $ProjectRoot ".aegis-npm-work"
$NpmCache = Join-Path $NpmWork "cache"
$NpmTemp = Join-Path $NpmWork "tmp"
New-Item -ItemType Directory -Path $NpmCache,$NpmTemp -Force | Out-Null
$previousNodeOptions = $env:NODE_OPTIONS
$previousTemp = $env:TEMP
$previousTmp = $env:TMP
$previousNpmCache = $env:npm_config_cache
try {
  $env:NODE_OPTIONS = "--max-old-space-size=1024"
  $env:TEMP = $NpmTemp
  $env:TMP = $NpmTemp
  $env:npm_config_cache = $NpmCache
  Push-Location $Frontend
  try {
    Write-Host "Regenerating package-lock.json for the corrected ESLint 9 dependency..." -ForegroundColor Yellow
    npm.cmd install --package-lock-only --ignore-scripts --no-audit --no-fund --maxsockets=1
    Assert-ExitCode "Frontend lockfile repair"
    Write-Host "Installing frontend dependencies..." -ForegroundColor Yellow
    npm.cmd ci --no-audit --no-fund --prefer-offline --maxsockets=1
    Assert-ExitCode "Frontend npm ci"
  } finally { Pop-Location }
} finally {
  $env:NODE_OPTIONS = $previousNodeOptions
  $env:TEMP = $previousTemp
  $env:TMP = $previousTmp
  $env:npm_config_cache = $previousNpmCache
}

if (-not (Test-Path $EnvFile)) {
  Write-Host "No local authentication file exists. Create the first administrator now." -ForegroundColor Yellow
  $AdminEmail = Read-Host "Administrator email"
  $AdminName = Read-Host "Administrator display name"
  if ([string]::IsNullOrWhiteSpace($AdminEmail) -or [string]::IsNullOrWhiteSpace($AdminName)) {
    throw "Administrator email and display name are required. No account was created."
  }
  & $Python (Join-Path $Backend "scripts\bootstrap_security.py") --email $AdminEmail --name $AdminName --role admin --cors-origin "http://localhost:3000"
  Assert-ExitCode "Secure administrator provisioning"
}
$envText = Get-Content -LiteralPath $EnvFile -Raw
foreach ($key in @("AEGIS_USERS_JSON", "AEGIS_AUTH_SECRET")) {
  if ($envText -notmatch "(?m)^$key=") { throw "backend\.env exists but $key is missing. It was not overwritten. Back it up and provision credentials deliberately." }
}

Write-Host "Running backend compilation and tests, frontend lint, TypeScript and production build..." -ForegroundColor Cyan
try {
  & (Join-Path $ProjectRoot "scripts\start-aegis-local.ps1") -ProjectRoot $ProjectRoot
  if (-not $?) {
    throw "Local verification/startup helper reported failure. AEGIS services were not declared ready."
  }
} catch {
  Write-Host "AEGIS REPAIR FAILED — no success status is being reported." -ForegroundColor Red
  Write-Host $_.Exception.Message -ForegroundColor Red
  throw
}

Write-Host "AEGIS verification/startup helper completed successfully." -ForegroundColor Green
