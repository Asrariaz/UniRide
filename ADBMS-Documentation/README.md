# UniRide ADBMS Project

## 1. Project title

**UniRide: MongoDB-Driven University Campus Transport Management**

## 2. Real-world problem statement

IoBM students require a controlled campus transport system for account approval, pickup groups, schedules, bus assignment, semester payment verification, seat claims, attendance, notifications and operational reporting. The system must store these relationships persistently and prevent duplicate or over-capacity seat assignments.

## 3. Objectives and scope

- Use MongoDB as the primary application database.
- Preserve role-based authentication for students, drivers and administrators.
- Complete persistent CRUD workflows for transport entities.
- Produce meaningful aggregation reports.
- Add supporting indexes and execution analysis.
- Demonstrate transaction commit and rollback safely.
- Preserve real records while testing backup/restoration in a separate database.

## 4. MongoDB design

- Primary database: `uniride`
- Local deployment: Docker MongoDB 8.0 on `127.0.0.1:27017`
- Data volume: `uniride_uniride-mongodb-data`
- Replica set: `rs0`
- Primary collections: `accounts`, `studentapplications`, `transportrecords`, `chatmessages`, `reservations`, `attendances`, `notifications`

### Relationships

- Account -> student/driver identity through `studentId` or `driverId`.
- Student -> bus and schedule through transport student data.
- Bus -> route and driver through bus documents.
- Reservation -> bus, schedule and student through `busId`, `scheduleId` and `studentId`.
- Attendance -> student, bus and schedule through `studentId`, `busId` and `scheduleId`.
- Payment -> student and semester through transport payment data.
- Chat message -> Account sender and Karachi area through `senderId` and `area`.
- Notification -> users/groups through `roles`, `studentId`, `readBy`, `busId`.

### Representative documents

Account:

```json
{
  "role": "student",
  "email": "demo.ayesha@iobm.edu.pk",
  "name": "Ayesha Ahmed",
  "active": true,
  "studentId": "IOBM-23-041",
  "area": "Gulshan-e-Iqbal",
  "profile": { "semester": 6, "pickupPoint": "NIPA Chowrangi" }
}
```

Reservation:

```json
{
  "slotId": "bus-gulshan:schedule-mwf-am:8",
  "busId": "bus-gulshan",
  "scheduleId": "schedule-mwf-am",
  "seatNumber": 8,
  "studentId": "IOBM-23-041",
  "status": "Approved",
  "activeStudentScheduleKey": "IOBM-23-041:schedule-mwf-am"
}
```

Attendance:

```json
{
  "studentId": "IOBM-23-041",
  "busId": "bus-gulshan",
  "scheduleId": "schedule-mwf-am",
  "serviceDate": "2026-12-10",
  "status": "Present"
}
```

## 5. CRUD operations

The application exposes authenticated REST CRUD operations. Transport entity CRUD is available under `/api/admin/transport/:type` and account CRUD under `/api/admin/accounts`.

Examples:

```text
POST   /api/admin/transport/buses
GET    /api/transport
PUT    /api/admin/transport/buses/:id
DELETE /api/admin/transport/buses/:id

POST   /api/admin/accounts
PATCH  /api/admin/accounts/:id
DELETE /api/admin/accounts/:id

POST   /api/student/reservations
PATCH  /api/admin/reservations/:slot
PUT    /api/driver/attendance
PATCH  /api/notifications/:id/read
POST   /api/chat/:area
```

Seat reservations, attendance, trip status and notification read states are persisted in MongoDB, not only React state.
