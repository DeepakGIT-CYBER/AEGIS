param(
  [switch]$StartLocal
)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$Backend = Join-Path $Root "backend"
$Frontend = Join-Path $Root "frontend"
$Venv = Join-Path $Backend ".venv"

Write-Host "AEGIS 3.0 verification — $Root" -ForegroundColor Cyan
if (-not (Test-Path $Venv)) { py -3 -m venv $Venv }
$Python = Join-Path $Venv "Scripts\python.exe"
$Pip = Join-Path $Venv "Scripts\pip.exe"

Push-Location $Backend
try {
  & $Pip install --upgrade pip
  & $Pip install -r requirements.txt
  Write-Host "Running backend tests..." -ForegroundColor Cyan
  & $Python -m pytest -q
  if ($LASTEXITCODE -ne 0) {
    Write-Warning "Backend tests failed. Reinstalling declared dependencies and retrying once."
    & $Pip install --force-reinstall -r requirements.txt
    & $Python -m pytest -q
    if ($LASTEXITCODE -ne 0) { throw "Backend tests still fail. Review pytest output; source code was not blindly rewritten." }
  }
  & $Python -m compileall -q app
  if ($LASTEXITCODE -ne 0) { throw "Backend syntax compilation failed." }
}
finally { Pop-Location }

Push-Location $Frontend
try {
  if (Test-Path (Join-Path $Frontend "package-lock.json")) { npm ci } else { npm install }
  if ($LASTEXITCODE -ne 0) { throw "Frontend dependency installation failed." }
  Write-Host "Running frontend type-check..." -ForegroundColor Cyan
  npx tsc --noEmit
  if ($LASTEXITCODE -ne 0) {
    Write-Warning "Type-check failed. Reinstalling locked dependencies and retrying once."
    if (Test-Path (Join-Path $Frontend "package-lock.json")) { npm ci } else { npm install }
    npx tsc --noEmit
    if ($LASTEXITCODE -ne 0) { throw "Frontend type-check still fails. Review compiler output." }
  }
  npm run lint
  if ($LASTEXITCODE -ne 0) { throw "ESLint failed. Review lint output." }
  $env:NEXT_PUBLIC_API_BASE_URL = "http://127.0.0.1:8000"
  npm run build
  if ($LASTEXITCODE -ne 0) { throw "Next.js production build failed." }
}
finally { Pop-Location }

Write-Host "All configured checks passed." -ForegroundColor Green
if ($StartLocal) {
  $EnvFile = Join-Path $Backend ".env"
  if (-not (Test-Path $EnvFile)) {
    $AdminEmail = Read-Host "Administrator email for this local AEGIS instance"
    $AdminName = Read-Host "Administrator display name"
    $Bootstrap = Join-Path $Backend "scripts\bootstrap_security.py"
    & $Python $Bootstrap --email $AdminEmail --name $AdminName --role admin
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $EnvFile)) {
      throw "Local security provisioning failed. No server was started."
    }
  }
  Write-Host "Starting backend and frontend in separate PowerShell windows..."
  $BackendLiteral = $Backend.Replace("'", "''")
  $FrontendLiteral = $Frontend.Replace("'", "''")
  $BackendCommand = 'Set-Location -LiteralPath "' + $BackendLiteral + '"; $env:PYTHONPATH=(Get-Location).Path; & "' + $Venv + '\Scripts\python.exe" -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000'
  $FrontendCommand = 'Set-Location -LiteralPath "' + $FrontendLiteral + '"; $env:NEXT_PUBLIC_API_BASE_URL="http://127.0.0.1:8000"; npm run dev'
  $BackendEncoded = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($BackendCommand))
  $FrontendEncoded = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($FrontendCommand))
  Start-Process -FilePath "powershell.exe" -ArgumentList @("-NoExit", "-EncodedCommand", $BackendEncoded)
  Start-Process -FilePath "powershell.exe" -ArgumentList @("-NoExit", "-EncodedCommand", $FrontendEncoded)
  Write-Host "Open http://localhost:3000 and sign in with the administrator account you provisioned." -ForegroundColor Green
}
