param([string]$ProjectRoot = (Split-Path -Parent $PSScriptRoot))
$ErrorActionPreference = "Stop"
$ProjectRoot = [IO.Path]::GetFullPath($ProjectRoot)
$Backend = Join-Path $ProjectRoot "backend"
$Frontend = Join-Path $ProjectRoot "frontend"
$Python = Join-Path $Backend ".venv\Scripts\python.exe"
$EnvFile = Join-Path $Backend ".env"
$Logs = Join-Path $ProjectRoot "logs"
$Stamp = Get-Date -Format "yyyyMMdd-HHmmss"

function Get-FreePort([int]$Start, [int]$End) {
  for ($port = $Start; $port -le $End; $port++) {
    if (-not (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)) { return $port }
  }
  throw "No free TCP port found in range $Start-$End."
}
function Test-Http([string]$Url) {
  try { return Invoke-WebRequest -Uri $Url -TimeoutSec 3 -UseBasicParsing } catch { return $null }
}

Write-Host "AEGIS local startup and connection repair" -ForegroundColor Cyan
Write-Host "Project: $ProjectRoot"
if (-not (Test-Path (Join-Path $Backend "app\main.py"))) { throw "Backend source not found." }
if (-not (Test-Path (Join-Path $Frontend "package.json"))) { throw "Frontend package.json not found." }
if (-not (Test-Path $EnvFile)) { throw "backend\.env is missing. Run scripts\verify-aegis.ps1 -StartLocal once to provision the administrator." }
if (-not (Test-Path $Python)) { throw "Backend virtual environment is missing. Run scripts\verify-aegis.ps1 first." }
if (-not (Test-Path (Join-Path $Frontend "node_modules"))) { throw "Frontend dependencies are missing. Run npm ci in the frontend folder." }

New-Item -ItemType Directory -Path $Logs -Force | Out-Null
$SecureBackupRoot = Join-Path $env:LOCALAPPDATA "AEGIS\backups"
New-Item -ItemType Directory -Path $SecureBackupRoot -Force | Out-Null
$EnvBackup = Join-Path $SecureBackupRoot "backend-env-backup-$Stamp.env"
Copy-Item -LiteralPath $EnvFile -Destination $EnvBackup
$envText = Get-Content -LiteralPath $EnvFile -Raw
foreach ($required in @("AEGIS_USERS_JSON", "AEGIS_AUTH_SECRET")) {
  if ($envText -notmatch "(?m)^$required=") { throw "Required authentication setting $required is absent from backend\.env." }
}

# Preserve unknown processes; select free ports for both services.
$BackendPort = Get-FreePort 8000 8020
$FrontendPort = Get-FreePort 3000 3020
$origins = @("http://localhost:$FrontendPort","http://127.0.0.1:$FrontendPort","http://localhost:3000","http://127.0.0.1:3000") | Select-Object -Unique
$originValue = $origins -join ","
if ($envText -match "(?m)^AEGIS_CORS_ORIGINS=.*$") {
  $envText = [regex]::Replace($envText, "(?m)^AEGIS_CORS_ORIGINS=.*$", "AEGIS_CORS_ORIGINS='$originValue'")
} else {
  $envText = $envText.TrimEnd() + [Environment]::NewLine + "AEGIS_CORS_ORIGINS='$originValue'" + [Environment]::NewLine
}
[IO.File]::WriteAllText($EnvFile, $envText, [Text.UTF8Encoding]::new($false))

$BackendStdout = Join-Path $Logs "backend-$Stamp.log"
$BackendStderr = Join-Path $Logs "backend-error-$Stamp.log"
$FrontendStdout = Join-Path $Logs "frontend-$Stamp.log"
$FrontendStderr = Join-Path $Logs "frontend-error-$Stamp.log"
$env:PYTHONPATH = $Backend
$env:AEGIS_DB_PATH = Join-Path $Backend "aegis.db"
$env:AEGIS_CORS_ORIGINS = $originValue
$env:NEXT_PUBLIC_API_BASE_URL = "http://127.0.0.1:$BackendPort"
$NpmCmd = (Get-Command "npm.cmd" -ErrorAction Stop).Source
$NpxCmd = (Get-Command "npx.cmd" -ErrorAction Stop).Source

Write-Host "Running backend compile and test suite..." -ForegroundColor Cyan
Push-Location $Backend
try {
  & $Python -m compileall -q app
  if ($LASTEXITCODE -ne 0) { throw "Backend Python compilation failed." }
  & $Python -m pytest -q
  if ($LASTEXITCODE -ne 0) { throw "Backend test suite failed. No server was started." }
} finally { Pop-Location }

Write-Host "Running frontend lint, type-check and production build..." -ForegroundColor Cyan
Push-Location $Frontend
try {
  & $NpmCmd run lint
  if ($LASTEXITCODE -ne 0) { throw "Frontend lint failed. No server was started." }
  & $NpxCmd tsc --noEmit
  if ($LASTEXITCODE -ne 0) { throw "Frontend TypeScript check failed. No server was started." }
  & $NpmCmd run build
  if ($LASTEXITCODE -ne 0) { throw "Frontend production build failed. No server was started." }
} finally { Pop-Location }

Write-Host "Starting backend on 127.0.0.1:$BackendPort ..."
$backendArgs = @("-m","uvicorn","app.main:app","--host","127.0.0.1","--port","$BackendPort")
$backendProc = Start-Process -FilePath $Python -ArgumentList $backendArgs -WorkingDirectory $Backend -RedirectStandardOutput $BackendStdout -RedirectStandardError $BackendStderr -PassThru

$backendReady = $false
for ($i = 0; $i -lt 40; $i++) {
  Start-Sleep -Seconds 1
  $health = Test-Http "http://127.0.0.1:$BackendPort/health/ready"
  $openapi = Test-Http "http://127.0.0.1:$BackendPort/openapi.json"
  if ($health -and $openapi) {
    $spec = $openapi.Content | ConvertFrom-Json
    if ($spec.paths.PSObject.Properties.Name -contains "/auth/login") { $backendReady = $true; break }
  }
  if ($backendProc.HasExited) { break }
}
if (-not $backendReady) {
  Write-Host "Backend failed readiness or does not expose /auth/login." -ForegroundColor Red
  if (Test-Path $BackendStderr) { Get-Content $BackendStderr -Tail 50 }
  if (Test-Path $BackendStdout) { Get-Content $BackendStdout -Tail 50 }
  throw "Backend startup verification failed. Logs are in $Logs."
}

$browserOrigin = "http://127.0.0.1:$FrontendPort"
try {
  $preflightHeaders = @{ Origin = $browserOrigin; "Access-Control-Request-Method" = "POST"; "Access-Control-Request-Headers" = "content-type" }
  $preflight = Invoke-WebRequest -Uri "http://127.0.0.1:$BackendPort/auth/login" -Method Options -Headers $preflightHeaders -TimeoutSec 5 -UseBasicParsing
  $allowedOrigin = $preflight.Headers["Access-Control-Allow-Origin"]
  if ($allowedOrigin -ne $browserOrigin) { throw "CORS did not allow $browserOrigin (returned '$allowedOrigin')." }
} catch {
  if ($_.Exception.Message -like "*CORS did not allow*") { throw }
  throw "Backend is up, but CORS preflight failed for $browserOrigin. $($_.Exception.Message)"
}

$env:NEXT_PUBLIC_API_BASE_URL = "http://127.0.0.1:$BackendPort"
Write-Host "Starting frontend on 127.0.0.1:$FrontendPort ..."
$frontendArgs = @("run","dev","--","--hostname","127.0.0.1","--port","$FrontendPort")
$frontendProc = Start-Process -FilePath $NpmCmd -ArgumentList $frontendArgs -WorkingDirectory $Frontend -RedirectStandardOutput $FrontendStdout -RedirectStandardError $FrontendStderr -PassThru

$frontendReady = $false
for ($i = 0; $i -lt 60; $i++) {
  Start-Sleep -Seconds 1
  $page = Test-Http "http://127.0.0.1:$FrontendPort/"
  if ($page -and $page.StatusCode -eq 200) { $frontendReady = $true; break }
  if ($frontendProc.HasExited) { break }
}
if (-not $frontendReady) {
  Write-Host "Frontend failed to start." -ForegroundColor Red
  if (Test-Path $FrontendStderr) { Get-Content $FrontendStderr -Tail 50 }
  if (Test-Path $FrontendStdout) { Get-Content $FrontendStdout -Tail 50 }
  throw "Frontend startup verification failed. Logs are in $Logs."
}

Write-Host "AEGIS LOCAL SERVICES VERIFIED" -ForegroundColor Green
Write-Host "Frontend:       http://127.0.0.1:$FrontendPort/"
Write-Host "Project page:   http://127.0.0.1:$FrontendPort/about"
Write-Host "Backend docs:   http://127.0.0.1:$BackendPort/docs"
Write-Host "Backend health: http://127.0.0.1:$BackendPort/health/ready"
Write-Host "Login API:      http://127.0.0.1:$BackendPort/auth/login"
Write-Host "Logs:           $Logs"
Write-Host "Environment backup: $EnvBackup"
Write-Host "Backend PID: $($backendProc.Id) | Frontend PID: $($frontendProc.Id)"
Start-Process "http://127.0.0.1:$FrontendPort/"
