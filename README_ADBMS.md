# UniRide ADBMS Presentation

## Requirements

- MongoDB Server running at `127.0.0.1:27017`
- Node.js and npm
- MongoDB Shell (`mongosh`)
- MongoDB Database Tools (`mongodump` and `mongorestore`) for backup and restore

## One-click launch

1. Open this project folder in VS Code.
2. Double-click `RUN_UNIRIDE_ADBMS.bat`.
3. Open `http://127.0.0.1:5173` if the browser does not open automatically.

The launcher verifies MongoDB, attempts replica-set setup for `rs0`, initializes collection validation and indexes, idempotently seeds demo records, and starts the API and frontend.

## Presentation database view

Double-click `SHOW_UNIRIDE_DATABASE.bat`. It prints database statistics, collection names and counts, sample documents, indexes, and key aggregation reports.

## ADBMS demonstration

Double-click `RUN_ADBMS_DEMO.bat`. It runs initialization, CRUD, aggregation, explain/statistics, validation, transaction, and database-inspection scripts in sequence.

## Database initialization

```bat
npm run adbms:init
```

This configures JSON-schema validation, synchronizes Mongoose indexes, and seeds or refreshes demo documents without deleting existing records.

## Backup

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\adbms-backup.ps1
```

The backup archive is placed under the temporary `UniRideADBMS` folder.

## Restore (destructive, confirmation required)

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\adbms-backup.ps1 -Restore -Archive "C:\path\to\uniride.archive"
```

The restore script requires typing `RESTORE` and does not modify the database unless confirmation is accepted.

## Replica set

The launcher runs `scripts\setup-replica-set.ps1`. The script preserves the existing database files, adds `replSetName: rs0` to the local MongoDB service configuration, restarts MongoDB, and initiates `rs0` on `127.0.0.1:27017`. Administrator permission may be required. Transactions are reported by the demo only when this succeeds.
