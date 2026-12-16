$ErrorActionPreference = "Stop"
$configPath = "C:\Program Files\MongoDB\Server\9.0\bin\mongod.cfg"

$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = New-Object Security.Principal.WindowsPrincipal($identity)
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  $arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`""
  $process = Start-Process -FilePath "powershell.exe" -ArgumentList $arguments -Verb RunAs -PassThru -Wait
  exit $process.ExitCode
}

$hello = mongosh "mongodb://127.0.0.1:27017/admin" --quiet --eval "JSON.stringify(db.hello())"
$helloObject = $hello | ConvertFrom-Json
if ($helloObject.setName) {
  Write-Host "MongoDB is already configured for replica set $($helloObject.setName)." -ForegroundColor Green
  exit 0
}

if (-not (Test-Path $configPath)) {
  throw "Expected MongoDB configuration was not found at $configPath."
}

$original = Get-Content $configPath -Raw
if ($original -match '(?m)^replication:\s*$') {
  $updated = [regex]::Replace($original, '(?ms)^replication:\s*.*?(?=^[A-Za-z][A-Za-z0-9]*:|\z)', "replication:`r`n  replSetName: rs0`r`n", 1)
} else {
  $updated = $original.TrimEnd() + "`r`n`r`nreplication:`r`n  replSetName: rs0`r`n"
}

Copy-Item $configPath (Join-Path $env:TEMP "mongod.cfg.adbms-backup-$((Get-Date -Format 'yyyyMMdd-HHmmss'))") -Force
[System.IO.File]::WriteAllText($configPath, $updated, (New-Object System.Text.UTF8Encoding($false)))

Restart-Service -Name MongoDB -ErrorAction Stop
for ($i = 0; $i -lt 30; $i++) {
  $ping = mongosh "mongodb://127.0.0.1:27017/admin" --quiet --eval "db.adminCommand({ping:1}).ok" 2>$null
  if ($ping -match "1") { break }
  Start-Sleep -Seconds 2
}

$state = mongosh "mongodb://127.0.0.1:27017/admin" --quiet --eval "try { JSON.stringify(rs.initiate({_id:'rs0',members:[{_id:0,host:'127.0.0.1:27017'}]})) } catch(e) { JSON.stringify({ok:0,error:e.message}) }"
Write-Host $state
Start-Sleep -Seconds 3

$primary = mongosh "mongodb://127.0.0.1:27017/uniride?directConnection=true&replicaSet=rs0" --quiet --eval "db.hello().isWritablePrimary"
if ($primary -ne "true") {
  throw "Replica set rs0 was configured but 127.0.0.1:27017 did not become primary."
}
Write-Host "MongoDB replica set rs0 is ready." -ForegroundColor Green
