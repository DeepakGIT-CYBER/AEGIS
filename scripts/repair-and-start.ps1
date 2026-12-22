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
Write-Host "AEGIS 3.0 — SAFE REPAIR, VERIFY AND START" -ForegroundColor Cyan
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

Write-Host "Installing exact frontend dependencies from package-lock.json..." -ForegroundColor Yellow
Push-Location $Frontend
try {
  npm.cmd ci --no-audit --no-fund
  Assert-ExitCode "Frontend npm ci"
} finally { Pop-Location }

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
& (Join-Path $ProjectRoot "scripts\start-aegis-local.ps1") -ProjectRoot $ProjectRoot

Write-Host "If the startup script reaches its final green status, use the exact local URLs it prints." -ForegroundColor Green
