# Security, Transactions and Recovery

## Security

- Passwords are hashed using bcrypt with cost 12.
- Password hashes are excluded from normal account queries.
- JWT authentication expires after 12 hours.
- Role middleware restricts student, driver and admin operations.
- Input validation rejects malformed emails, seat numbers, attendance statuses, notification roles and payment receipts.
- Reservation routes prevent duplicate active claims and reject seats outside capacity or outside the student's assigned bus.
- The application uses MongoDB unique constraints for account emails and reservation slot/student-schedule claims.

## Transactions

The local Docker server was safely changed to a single-node replica set named `rs0` after its existing data volume remained present.

The application transaction locations include:

- Student seat request/occupy/vacate.
- Admin seat approval/rejection.
- Multi-document application approval.

Transaction test:

```powershell
node scripts/adbms-transaction-test.js
```

Verified on `uniride_adbms_test`:

- Commit document count: `1`
- Rollback document count: `0`
- Intentional rollback: observed

The original `uniride` database was not used for the rollback test or deleted.

## Backup

```powershell
docker exec uniride-mongodb mongodump --db uniride --archive=/tmp/uniride-backup.archive
docker cp uniride-mongodb:/tmp/uniride-backup.archive ./uniride-backup.archive
```

## Restore test

```powershell
docker exec -i uniride-mongodb mongorestore --archive=/tmp/uniride-backup.archive --nsFrom="uniride.*" --nsTo="uniride_adbms_test.*"
```

Alternatively:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/adbms-backup.ps1
```

The restore script restores only into `uniride_adbms_test` and never drops or restores `uniride`.

Verified restore: 58 source documents restored, 0 failures. The original `uniride` database was not restored or dropped.
