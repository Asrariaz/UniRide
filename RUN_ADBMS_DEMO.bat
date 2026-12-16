@echo off
setlocal
cd /d "%~dp0"
title UniRide ADBMS Demonstrations

echo ==================================================
echo 1. DATABASE INITIALIZATION AND SEEDING
echo ==================================================
call npm run adbms:init

echo.
echo ==================================================
echo 2. COMPLETE CRUD DEMONSTRATION
echo ==================================================
call npm run adbms:crud

echo.
echo ==================================================
echo 3. AGGREGATION PIPELINE REPORTS
echo ==================================================
call npm run adbms:reports

echo.
echo ==================================================
echo 4. INDEXES AND EXECUTION STATISTICS
echo ==================================================
call npm run adbms:indexes

echo.
echo ==================================================
echo 5. COLLECTION VALIDATION REJECTION
echo ==================================================
call npm run adbms:validation

echo.
echo ==================================================
echo 6. TRANSACTION COMMIT AND ROLLBACK
echo ==================================================
call npm run adbms:transaction
if errorlevel 1 echo Transaction demonstration FAILED - replica set rs0 is not available.

echo.
echo ==================================================
echo 7. DATABASE INSPECTION
echo ==================================================
call npm run adbms:inspect

echo.
echo Demonstration finished.
pause
