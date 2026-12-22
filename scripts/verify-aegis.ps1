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
  # Windows can leave Next.js files locked after an interrupted dev/build process.
  # Stop only Node processes whose command line points into this AEGIS frontend.
  $FrontendMarker = $Frontend.Replace("\\", "/")
  $AegisNodeProcesses = @(Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" |
    Where-Object {
      $_.CommandLine -and
      ($_.CommandLine.Replace("\\", "/").IndexOf($FrontendMarker, [StringComparison]::OrdinalIgnoreCase) -ge 0)
    })
  foreach ($Process in $AegisNodeProcesses) {
    Write-Host ("Stopping stale AEGIS Node process PID " + $Process.ProcessId) -ForegroundColor Yellow
    Stop-Process -Id $Process.ProcessId -Force -ErrorAction SilentlyContinue
  }
  if ($AegisNodeProcesses.Count -gt 0) { Start-Sleep -Seconds 3 }

  $NodeModules = Join-Path $Frontend "node_modules"
  if (Test-Path $NodeModules) {
    $Quarantine = Join-Path $Frontend ("node_modules.recovery-" + (Get-Date -Format "yyyyMMddHHmmss"))
    try {
      Move-Item -LiteralPath $NodeModules -Destination $Quarantine -ErrorAction Stop
      Write-Host ("Existing dependency tree preserved at " + $Quarantine) -ForegroundColor Yellow
    } catch {
      throw "Windows still has files locked under frontend\\node_modules. Close AEGIS terminals/editors using its Node process, then rerun. No dependency files were deleted. Details: $($_.Exception.Message)"
    }
  }

  $LockFile = Join-Path $Frontend "package-lock.json"
  if (-not (Test-Path $LockFile)) { throw "frontend/package-lock.json is missing; refusing a non-reproducible install." }
  $NpmCache = Join-Path $env:TEMP ("aegis-npm-cache-" + (Get-Date -Format "yyyyMMddHHmmss"))
  New-Item -ItemType Directory -Path $NpmCache -Force | Out-Null

  $InstallSucceeded = $false
  for ($Attempt = 1; $Attempt -le 2; $Attempt++) {
    Write-Host ("Installing locked frontend dependencies (attempt " + $Attempt + " of 2)...") -ForegroundColor Cyan
    & npm.cmd ci --no-audit --no-fund --maxsockets=1 --cache $NpmCache
    if ($LASTEXITCODE -eq 0) {
      $InstallSucceeded = $true
      break
    }
    if ($Attempt -lt 2) {
      Write-Host "npm ci failed; retrying once with a fresh temporary cache." -ForegroundColor Yellow
      $NpmCache = Join-Path $env:TEMP ("aegis-npm-cache-retry-" + [guid]::NewGuid().ToString("N"))
      New-Item -ItemType Directory -Path $NpmCache -Force | Out-Null
      Start-Sleep -Seconds 3
    }
  }
  if (-not $InstallSucceeded) {
    throw "Frontend dependency installation failed twice. The old node_modules tree is preserved in its recovery folder. Review npm's error log; do not delete the recovery folder."
  }

  npx.cmd tsc --noEmit
  if ($LASTEXITCODE -ne 0) { throw "Frontend TypeScript check failed." }

  npm.cmd run lint
  if ($LASTEXITCODE -ne 0) { throw "Frontend lint failed." }

  $env:NEXT_PUBLIC_API_BASE_URL = "http://127.0.0.1:8000"
  npm.cmd run build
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
