# Testing, Evidence and Final Checklist

## Automated validation

- Backend test suite: 9 tests total after adding persistence and authorization coverage.
- Production frontend: `npm --prefix frontend run build`.
- Syntax checks: `node --check backend/server.js` and demo seed.
- MongoDB health: `ok`.

## API persistence evidence

- Admin aggregation endpoint returned all five report categories.
- Notification `PATCH` read state returned `200`, then appeared in `/api/transport`.
- Student seat number `999` was rejected with HTTP `400`.
- Driver attendance save returned `200`, and the updated Present status appeared in `/api/transport`.
- Driver trip pause returned `200`, transport reload reported `Paused`, resume returned `200`, and reload reported `On Route`.
- Backup/restore restored 58 documents into the separate test database with no failures.
- Replica-set transaction commit count was `1`; intentional rollback count was `0`.

## Browser workflow evidence

Record screenshots here for submission:

- [ ] Admin login and operations dashboard.
- [ ] MongoDB aggregation report panel.
- [ ] Student dashboard and seat reservation.
- [ ] Student notification mark-read/reload.
- [ ] Driver passenger and attendance screen.
- [ ] Driver trip control reload.
- [ ] Mobile 390px viewport with no horizontal overflow.
- [ ] `npm test` terminal output.
- [ ] `npm --prefix frontend run build` terminal output.
- [ ] MongoDB `explain("executionStats")` output.
- [ ] Transaction commit/rollback output.
- [ ] Backup/restore output.

## Changed implementation files

- `backend/models/Reservation.js`
- `backend/models/Attendance.js`
- `backend/models/Notification.js`
- `backend/models/Account.js`
- `backend/models/TransportRecord.js`
- `backend/models/StudentApplication.js`
- `backend/models/ChatMessage.js`
- `backend/demoSeed.js`
- `backend/server.js`
- `backend/test/server.test.js`
- `frontend/src/context/SimulatorContext.jsx`
- `frontend/src/pages/AdminPages.jsx`
- `compose.yaml`
- `scripts/adbms-backup.ps1`
- `scripts/adbms-explain.js`
- `scripts/adbms-transaction-test.js`
- `ADBMS-Documentation/*`
