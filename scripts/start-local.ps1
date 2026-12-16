$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $projectRoot

function Test-DockerEngine {
  docker info --format '{{.ServerVersion}}' 2>$null | Out-Null
  return $LASTEXITCODE -eq 0
}

if (!(Test-DockerEngine)) {
  $dockerDesktop = Join-Path $env:LOCALAPPDATA "Programs\DockerDesktop\Docker Desktop.exe"
  if (!(Test-Path $dockerDesktop)) {
    throw "Docker Desktop is installed but its application could not be found. Install or start Docker Desktop, then rerun npm run local."
  }
  Start-Process -FilePath $dockerDesktop
  $dockerDeadline = (Get-Date).AddMinutes(3)
  while (!(Test-DockerEngine) -and (Get-Date) -lt $dockerDeadline) {
    Start-Sleep -Seconds 5
  }
  if (!(Test-DockerEngine)) {
    throw "Docker Desktop did not become ready. Open Docker Desktop, resolve its startup warning, and rerun npm run local."
  }
}

docker compose up -d mongodb
if ($LASTEXITCODE -ne 0) {
  throw "Could not start the UniRide MongoDB container."
}

$mongoReady = $false
for ($attempt = 0; $attempt -lt 36; $attempt++) {
  docker compose exec -T mongodb mongosh --quiet --eval "db.adminCommand('ping').ok" 2>$null | Out-Null
  if ($LASTEXITCODE -eq 0) {
    $mongoReady = $true
    break
  }
  Start-Sleep -Seconds 5
}
if (!$mongoReady) {
  throw "MongoDB container started but did not become healthy. Check `docker compose logs mongodb`."
}

$localEnvPath = Join-Path $projectRoot "backend\.env.local"
$createdCredentials = $false
if (!(Test-Path $localEnvPath)) {
  $jwtBytes = New-Object byte[] 48
  $random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try {
    $random.GetBytes($jwtBytes)
  } finally {
    $random.Dispose()
  }
  $jwtSecret = [System.BitConverter]::ToString($jwtBytes).Replace("-", "").ToLowerInvariant()
  $passwordBytes = New-Object byte[] 24
  $random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try {
    $random.GetBytes($passwordBytes)
  } finally {
    $random.Dispose()
  }
  $adminPassword = [Convert]::ToBase64String($passwordBytes).TrimEnd("=").Replace("+", "A").Replace("/", "B")
  $email = "admin@iobm.edu.pk"
  $origins = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174,http://localhost:4173,http://127.0.0.1:4173"
  $envLines = @(
    "MONGODB_URI=mongodb://127.0.0.1:27017/uniride",
    "JWT_SECRET=$jwtSecret",
    "CLIENT_ORIGIN=$origins",
    "BOOTSTRAP_ADMIN_EMAIL=$email",
    "BOOTSTRAP_ADMIN_PASSWORD=$adminPassword",
    'BOOTSTRAP_ADMIN_NAME="Transport Administrator"'
  )
  [System.IO.File]::WriteAllLines($localEnvPath, $envLines, (New-Object System.Text.UTF8Encoding($false)))
  $createdCredentials = $true
  Write-Host ""
  Write-Host "Created private local settings in backend\.env.local (excluded from Git)." -ForegroundColor Green
  Write-Host "Save this initial admin login before continuing:" -ForegroundColor Yellow
  Write-Host "Email:    $email"
  Write-Host "Password: $adminPassword"
  Write-Host ""
} else {
  Write-Host "Using existing backend\.env.local settings." -ForegroundColor Green
  $localSettings = Get-Content $localEnvPath
  $emailLine = $localSettings | Where-Object { $_ -match '^BOOTSTRAP_ADMIN_EMAIL=' } | Select-Object -First 1
  $passwordLine = $localSettings | Where-Object { $_ -match '^BOOTSTRAP_ADMIN_PASSWORD=' } | Select-Object -First 1
  if ($emailLine -and $passwordLine) {
    Write-Host "Initial admin email:    $($emailLine -replace '^BOOTSTRAP_ADMIN_EMAIL=', '')"
    Write-Host "Initial admin password: $($passwordLine -replace '^BOOTSTRAP_ADMIN_PASSWORD=', '')"
  } else {
    Write-Host "Admin bootstrap settings are not present in backend\.env.local. Existing database accounts are unchanged." -ForegroundColor Yellow
  }
}

if ($createdCredentials) {
  Write-Host "A bootstrap admin will be created on first successful API startup if this database has no admin yet." -ForegroundColor Yellow
}
Write-Host "Starting the UniRide API and frontend. Open http://localhost:5173 when both are ready." -ForegroundColor Cyan
$env:DEMO_MODE = "true"
npm run dev:all
if ($LASTEXITCODE -ne 0) {
  throw "UniRide development services exited with an error."
}
