param(
  [string]$BackupRoot = (Join-Path $env:TEMP "UniRideADBMS"),
  [switch]$Restore,
  [string]$Archive
)

$toolsPath = "C:\Program Files\MongoDB\Tools\100\bin"
if (Test-Path $toolsPath) { $env:Path = "$toolsPath;$env:Path" }

$mongodump = Get-Command mongodump -ErrorAction SilentlyContinue
$mongorestore = Get-Command mongorestore -ErrorAction SilentlyContinue
if (-not $mongodump -or -not $mongorestore) {
  throw "MongoDB Database Tools are required. Add mongodump and mongorestore to PATH."
}

New-Item -ItemType Directory -Force -Path $BackupRoot | Out-Null
if ($Restore) {
  if (-not $Archive) { throw "Provide -Archive <backup archive> for restore." }
  if (-not (Test-Path $Archive)) { throw "Backup archive not found: $Archive" }
  $confirmation = Read-Host "RESTORE will replace existing documents in uniride. Type RESTORE to continue"
  if ($confirmation -ne "RESTORE") { throw "Restore cancelled; existing data was not changed." }
  & mongorestore --uri="mongodb://127.0.0.1:27017/uniride" --drop --archive="$Archive"
  if ($LASTEXITCODE -ne 0) { throw "mongorestore failed." }
  Write-Host "Restore completed for uniride."
} else {
  $archive = Join-Path $BackupRoot "uniride-$((Get-Date -Format 'yyyyMMdd-HHmmss')).archive"
  & mongodump --uri="mongodb://127.0.0.1:27017/uniride" --archive="$archive"
  if ($LASTEXITCODE -ne 0) { throw "mongodump failed." }
  Write-Host "Backup completed: $archive"
}
