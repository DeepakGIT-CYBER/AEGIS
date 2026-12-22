param(
  [switch]$StartLocal
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$Backend = Join-Path $Root "backend"
$Frontend = Join-Path $Root "frontend"
$Venv = Join-Path $Backend ".venv"

Write-Host "AEGIS 3.0 verification" -ForegroundColor Cyan
Write-Host ("Repository: " + $Root)

if (-not (Test-Path $Venv)) {
  py -3 -m venv $Venv
  if ($LASTEXITCODE -ne 0) { throw "Python virtual environment creation failed." }
}

$Python = Join-Path $Venv "Scripts\python.exe"
if (-not (Test-Path $Python)) { throw "Python was not found in the backend virtual environment." }

Push-Location $Backend
try {
  # Do not self-upgrade pip during project verification. Windows pip.exe launchers
  # can fail while replacing their own executable; the project does not require it.
  & $Python -m pip install -r requirements.txt
  if ($LASTEXITCODE -ne 0) { throw "Backend dependency installation failed." }
  & $Python -m compileall -q app
  if ($LASTEXITCODE -ne 0) { throw "Backend Python compilation failed." }
  & $Python -m pytest -q
  if ($LASTEXITCODE -ne 0) { throw "Backend tests failed. Review the pytest output; source code was not blindly rewritten." }
}
finally {
  Pop-Location
}

Push-Location $Frontend
try {
  if (Test-Path (Join-Path $Frontend "package-lock.json")) {
    npm ci
  } else {
    npm install
  }
  if ($LASTEXITCODE -ne 0) { throw "Frontend dependency installation failed." }

  npx tsc --noEmit
  if ($LASTEXITCODE -ne 0) { throw "Frontend TypeScript check failed." }

  npm run lint
  if ($LASTEXITCODE -ne 0) { throw "Frontend lint failed." }

  $env:NEXT_PUBLIC_API_BASE_URL = "http://127.0.0.1:8000"
  npm run build
  if ($LASTEXITCODE -ne 0) { throw "Frontend production build failed." }
}
finally {
  Pop-Location
}

Write-Host "All configured local checks passed." -ForegroundColor Green

if ($StartLocal) {
  $EnvFile = Join-Path $Backend ".env"
  if (-not (Test-Path $EnvFile)) {
    $AdminEmail = Read-Host "Administrator email for this local AEGIS instance"
    $AdminName = Read-Host "Administrator display name"
    $Bootstrap = Join-Path $Backend "scripts\bootstrap_security.py"
    & $Python $Bootstrap --email $AdminEmail --name $AdminName --role admin
    if ($LASTEXITCODE -ne 0) { throw "Administrator provisioning failed." }
    if (-not (Test-Path $EnvFile)) { throw "The backend .env file was not created." }
  }

  $env:PYTHONPATH = $Backend
  $env:NEXT_PUBLIC_API_BASE_URL = "http://127.0.0.1:8000"
  Start-Process -FilePath $Python -ArgumentList @("-m", "uvicorn", "app.main:app", "--reload", "--host", "127.0.0.1", "--port", "8000") -WorkingDirectory $Backend
  Start-Process -FilePath "npm.cmd" -ArgumentList @("run", "dev") -WorkingDirectory $Frontend
  Write-Host "Local servers launched. Open http://localhost:3000." -ForegroundColor Green
}
