# Aggregation Pipelines and Indexing

## Aggregation reports

Admin endpoint:

```text
GET /api/admin/reports
```

### Students by area

```javascript
[
  { $match: { type: "students" } },
  { $group: { _id: { $ifNull: ["$data.area", "Unassigned"] }, studentCount: { $sum: 1 } } },
  { $sort: { studentCount: -1, _id: 1 } }
]
```

### Payment totals

```javascript
[
  { $match: { type: "payments" } },
  {
    $group: {
      _id: null,
      totalPayments: { $sum: 1 },
      approvedPayments: { $sum: { $cond: [{ $eq: ["$data.status", "Approved"] }, 1, 0] } },
      pendingPayments: { $sum: { $cond: [{ $eq: ["$data.status", "Pending"] }, 1, 0] } }
    }
  }
]
```

The report endpoint also calculates bus/schedule seat occupancy and utilization, route-wise student count, and attendance summary by schedule/status.

## Indexes

- `accounts`: unique email; role/active; role/studentId; role/driverId.
- `transportrecords`: unique type/recordId; type+area; type+status; type+studentId; type+busId/scheduleId.
- `reservations`: unique slotId; sparse unique student/schedule key; bus/schedule/status; student/schedule/status.
- `attendances`: unique student/schedule/serviceDate; bus/schedule/date/status; date/schedule.
- `notifications`: roles/createdAt; studentId/createdAt; busId/createdAt.
- `chatmessages`: area/createdAt; senderId/createdAt.
- `studentapplications`: email/status and pending email/student-ID indexes.

## Explain result

Run:

```powershell
node scripts/adbms-explain.js
```

Verified post-index query for Gulshan-e-Iqbal:

- Documents returned: `3`
- Total keys examined: `3`
- Total documents examined: `3`
- Examined document ratio: `1.0`

A separate `uniride_adbms_test` database compared the same query before and after the area index:

- Before: 3 returned, 4 keys examined, 4 documents examined.
- After: 3 returned, 3 keys examined, 3 documents examined.

The comparison database is small, so document counts are already low; the index still prevents collection-wide matching logic and is part of the verified query plan.
