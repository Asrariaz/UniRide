@echo off
setlocal
cd /d "%~dp0"
title UniRide ADBMS Presentation

echo ==================================================
echo UniRide - ADBMS Presentation Launcher
echo ==================================================

echo [1/6] Checking MongoDB on 127.0.0.1:27017...
mongosh "mongodb://127.0.0.1:27017/admin" --quiet --eval "db.adminCommand({ping:1}).ok" >nul 2>&1
if errorlevel 1 (
  echo MongoDB is not reachable. Start MongoDB Server, then rerun this file.
  pause
  exit /b 1
)
echo MongoDB is reachable.

echo [2/6] Ensuring replica set rs0 (for transactions)...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\setup-replica-set.ps1"
if errorlevel 1 echo WARNING: Automatic replica-set setup did not complete. Transactions remain unverified.

echo [3/6] Waiting for MongoDB primary/readiness...
for /l %%I in (1,1,30) do (
  mongosh "mongodb://127.0.0.1:27017/uniride?directConnection=true&replicaSet=rs0" --quiet --eval "db.hello().isWritablePrimary" 2>nul | findstr /ix "true" >nul
  if not errorlevel 1 goto mongodb_ready
  timeout /t 2 /nobreak >nul
)
echo WARNING: rs0 primary was not confirmed. Standalone database operations will still be tried.
:mongodb_ready

echo [4/6] Initializing validation, indexes, and demo data...
call npm run adbms:init
if errorlevel 1 (
  echo Database initialization failed.
  pause
  exit /b 1
)

echo [5/6] Starting Express API and React frontend...
set "DEMO_MODE=true"
start "UniRide API and Frontend" cmd /k "cd /d "%~dp0" && set "DEMO_MODE=true" && npm run dev:all"

echo [6/6] Waiting for the application...
for /l %%I in (1,1,30) do (
  curl -fsS http://127.0.0.1:5000/api/health >nul 2>&1
  if not errorlevel 1 curl -fsS http://127.0.0.1:5173/ >nul 2>&1
  if not errorlevel 1 goto app_ready
  timeout /t 2 /nobreak >nul
)
echo ERROR: The API or frontend did not become ready.
pause
exit /b 1
:app_ready
start http://127.0.0.1:5173
echo UniRide is launching at http://127.0.0.1:5173
pause
