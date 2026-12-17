const bcrypt = require("bcryptjs");
const Account = require("./models/Account");
const Attendance = require("./models/Attendance");
const ChatMessage = require("./models/ChatMessage");
const Notification = require("./models/Notification");
const Reservation = require("./models/Reservation");
const TransportRecord = require("./models/TransportRecord");

const students = [
  {
    id: "IOBM-23-041",
    name: "Ayesha Ahmed",
    email: "demo.ayesha@iobm.edu.pk",
    phone: "+92 300 123 4567",
    department: "Business Administration",
    semester: 6,
    area: "Gulshan-e-Iqbal",
    pickupPoint: "NIPA Chowrangi",
    routeId: "route-gulshan",
    scheduleId: "schedule-mwf-am",
    busId: "bus-gulshan",
  },
  {
    id: "IOBM-24-118",
    name: "Hamza Raza",
    email: "demo.hamza@iobm.edu.pk",
    phone: "+92 301 234 5678",
    department: "Computer Science",
    semester: 4,
    area: "Gulshan-e-Iqbal",
    pickupPoint: "Maskan Gate",
    routeId: "route-gulshan",
    scheduleId: "schedule-mwf-am",
    busId: "bus-gulshan",
  },
  {
    id: "IOBM-24-054",
    name: "Sana Malik",
    email: "demo.sana@iobm.edu.pk",
    phone: "+92 302 345 6789",
    department: "Accounting & Finance",
    semester: 4,
    area: "Gulshan-e-Iqbal",
    pickupPoint: "Aladdin Park",
    routeId: "route-gulshan",
    scheduleId: "schedule-mwf-am",
    busId: "bus-gulshan",
  },
  {
    id: "IOBM-22-076",
    name: "Hira Siddiqui",
    email: "demo.hira@iobm.edu.pk",
    phone: "+92 333 456 7890",
    department: "Business Administration",
    semester: 8,
    area: "Gulistan-e-Jauhar",
    pickupPoint: "Kamran Chowrangi",
    routeId: "route-jauhar",
    scheduleId: "schedule-tth-am",
    busId: "bus-jauhar",
  },
];

const drivers = [
  {
    id: "DRV-DEMO-01",
    name: "Usman Qureshi",
    email: "demo.usman@iobm.edu.pk",
    phone: "+92 321 111 2233",
    license: "KHI-DRV-20481",
    status: "On duty",
    area: "Gulshan-e-Iqbal",
    busId: "bus-gulshan",
    routeId: "route-gulshan",
  },
  {
    id: "DRV-DEMO-02",
    name: "Farhan Ali",
    email: "demo.farhan@iobm.edu.pk",
    phone: "+92 322 222 3344",
    license: "KHI-DRV-31726",
    status: "On duty",
    area: "Gulistan-e-Jauhar",
    busId: "bus-jauhar",
    routeId: "route-jauhar",
  },
];

const routes = [
  {
    id: "route-gulshan",
    name: "Gulshan Express",
    area: "Gulshan-e-Iqbal",
    stops: ["NIPA Chowrangi", "Maskan Gate", "Aladdin Park", "IoBM Campus"],
    coordinates: [
      [24.9165, 67.0975],
      [24.9142, 67.1028],
      [24.9087, 67.1102],
      [24.8984, 67.1168],
      [24.7966, 67.1289],
    ],
    color: "#20bfa9",
  },
  {
    id: "route-jauhar",
    name: "Jauhar Connector",
    area: "Gulistan-e-Jauhar",
    stops: ["Kamran Chowrangi", "Jauhar Mor", "NIPA Chowrangi", "IoBM Campus"],
    coordinates: [
      [24.9253, 67.1301],
      [24.9182, 67.1252],
      [24.9165, 67.0975],
      [24.8874, 67.1161],
      [24.7966, 67.1289],
    ],
    color: "#a78bfa",
  },
];

const schedules = [
  {
    id: "schedule-mwf-am",
    label: "Mon · Wed · Fri Morning",
    short: "MWF · Morning",
    time: "7:30 AM – 9:00 AM",
    active: true,
    buses: ["bus-gulshan"],
  },
  {
    id: "schedule-tth-am",
    label: "Tue · Thu Morning",
    short: "TTh · Morning",
    time: "7:45 AM – 9:15 AM",
    active: true,
    buses: ["bus-jauhar"],
  },
];

const buses = [
  {
    id: "bus-gulshan",
    code: "UR-G01",
    registration: "BRS-241 · Karachi",
    capacity: 21,
    driverId: "DRV-DEMO-01",
    routeId: "route-gulshan",
    status: "On Route",
    location: [24.9142, 67.1028],
    locationLabel: "Near Maskan Gate",
    etaMinutes: 18,
    seatPlans: {
      "schedule-mwf-am": {
        occupied: {
          3: { studentId: "IOBM-24-118", name: "Hamza Raza" },
        },
        reserved: {
          8: { studentId: "IOBM-23-041", name: "Ayesha Ahmed" },
        },
        pending: {
          11: { studentId: "IOBM-24-054", name: "Sana Malik" },
        },
      },
    },
    gps: { progress: 0.22, running: true, status: "On Route", speed: 0, stopIndex: 1 },
  },
  {
    id: "bus-jauhar",
    code: "UR-J02",
    registration: "BRS-318 · Karachi",
    capacity: 18,
    driverId: "DRV-DEMO-02",
    routeId: "route-jauhar",
    status: "Approaching Stop",
    location: [24.9182, 67.1252],
    locationLabel: "Near Jauhar Mor",
    etaMinutes: 11,
    seatPlans: {
      "schedule-tth-am": {
        occupied: {
          2: { studentId: "IOBM-22-076", name: "Hira Siddiqui" },
        },
        reserved: {},
        pending: {},
      },
    },
    gps: { progress: 0.32, running: true, status: "Approaching Stop", speed: 0, stopIndex: 1 },
  },
];

const payments = [
  {
    id: "payment-demo-ayesha",
    studentId: "IOBM-23-041",
    studentName: "Ayesha Ahmed",
    semester: "Fall 2026",
    payerName: "Ayesha Ahmed",
    reference: "DEMO-HBL-26041",
    paymentDate: "2026-12-02",
    amount: 62500,
    method: "HBL Bank Transfer",
    receiptName: "Ayesha-Ahmed-transport-fee.pdf",
    status: "Approved",
    submittedAt: "2026-12-02T10:15:00.000Z",
    reviewedAt: "2026-12-03T08:30:00.000Z",
    rejectionReason: "",
  },
  {
    id: "payment-demo-hamza",
    studentId: "IOBM-24-118",
    studentName: "Hamza Raza",
    semester: "Fall 2026",
    payerName: "Hamza Raza",
    reference: "DEMO-EZCASH-24118",
    paymentDate: "2026-11-28",
    amount: 62500,
    method: "Easypaisa",
    receiptName: "Hamza-Raza-receipt.jpg",
    status: "Pending",
    submittedAt: "2026-11-28T08:40:00.000Z",
    rejectionReason: "",
  },
  {
    id: "payment-demo-hira",
    studentId: "IOBM-22-076",
    studentName: "Hira Siddiqui",
    semester: "Fall 2026",
    payerName: "Hira Siddiqui",
    reference: "DEMO-MCB-22076",
    paymentDate: "2026-11-25",
    amount: 62500,
    method: "MCB Bank Transfer",
    receiptName: "Hira-Siddiqui-receipt.pdf",
    status: "Rejected",
    submittedAt: "2026-11-25T13:05:00.000Z",
    rejectionReason: "Please upload a clearer receipt showing the transaction reference.",
  },
];

const attendance = [
  { id: "attendance-demo-ayesha", studentId: "IOBM-23-041", status: "Present" },
  { id: "attendance-demo-hamza", studentId: "IOBM-24-118", status: "Present" },
  { id: "attendance-demo-sana", studentId: "IOBM-24-054", status: "Absent" },
  { id: "attendance-demo-hira", studentId: "IOBM-22-076", status: "Present" },
];

const journeys = [
  { id: "journey-demo-ayesha-1", studentId: "IOBM-23-041", busId: "bus-gulshan", route: "Gulshan Express", date: "Dec 9, 2026", pickup: "NIPA Chowrangi", arrival: "8:42 AM", attendance: "Present", fare: 250 },
  { id: "journey-demo-ayesha-2", studentId: "IOBM-23-041", busId: "bus-gulshan", route: "Gulshan Express", date: "Dec 7, 2026", pickup: "NIPA Chowrangi", arrival: "8:48 AM", attendance: "Present", fare: 250 },
  { id: "journey-demo-hamza-1", studentId: "IOBM-24-118", busId: "bus-gulshan", route: "Gulshan Express", date: "Dec 9, 2026", pickup: "Maskan Gate", arrival: "8:45 AM", attendance: "Present", fare: 250 },
  { id: "journey-demo-hira-1", studentId: "IOBM-22-076", busId: "bus-jauhar", route: "Jauhar Connector", date: "Dec 8, 2026", pickup: "Kamran Chowrangi", arrival: "8:51 AM", attendance: "Present", fare: 275 },
];

const notifications = [
  { id: "notice-demo-seat", title: "Seat reservation confirmed", body: "Seat 8 is reserved for you on UR-G01 · Gulshan Express.", category: "Seat", roles: ["student"], studentId: "IOBM-23-041", read: false, createdAt: "2026-12-09T06:25:00.000Z" },
  { id: "notice-demo-payment", title: "Semester payment approved", body: "Your Fall 2026 transport payment has been approved. Your transport access is active.", category: "Payment", roles: ["student", "admin"], studentId: "IOBM-23-041", read: false, createdAt: "2026-12-03T08:31:00.000Z" },
  { id: "notice-demo-bus", title: "Morning shuttle update", body: "UR-G01 is scheduled to reach Maskan Gate at approximately 7:55 AM.", category: "Bus", roles: ["student", "driver", "admin"], read: false, createdAt: "2026-12-09T06:05:00.000Z" },
  { id: "notice-demo-driver", title: "Passenger manifest updated", body: "Sana Malik has a pending seat request for UR-G01.", category: "Seat", roles: ["driver", "admin"], read: false, createdAt: "2026-12-09T06:12:00.000Z" },
  { id: "notice-demo-admin", title: "Payment needs verification", body: "Hamza Raza submitted a Fall 2026 receipt for manual review.", category: "Payment", roles: ["admin"], read: false, createdAt: "2026-11-28T08:41:00.000Z" },
];

const demoMessages = [
  { area: "Gulshan-e-Iqbal", senderEmail: "demo.usman@iobm.edu.pk", text: "Good morning! UR-G01 is leaving NIPA at 7:35 AM. Please be at your stop a few minutes early.", minutesAgo: 95 },
  { area: "Gulshan-e-Iqbal", senderEmail: "demo.ayesha@iobm.edu.pk", text: "Thanks, Usman bhai. I’ll be at NIPA by 7:30.", minutesAgo: 88 },
  { area: "Gulshan-e-Iqbal", senderEmail: "demo.hamza@iobm.edu.pk", text: "Is the pickup still at the Maskan Gate side today?", minutesAgo: 74 },
  { area: "Gulshan-e-Iqbal", senderEmail: "demo.usman@iobm.edu.pk", text: "Yes, same stop. I’ll post an update here if traffic changes the ETA.", minutesAgo: 70 },
  { area: "Gulistan-e-Jauhar", senderEmail: "demo.farhan@iobm.edu.pk", text: "UR-J02 is at Kamran Chowrangi. Next stop is Jauhar Mor.", minutesAgo: 52 },
  { area: "Gulistan-e-Jauhar", senderEmail: "demo.hira@iobm.edu.pk", text: "I’m at the stop now, thank you!", minutesAgo: 46 },
];

const notificationTime = new Date("2026-12-09T06:30:00.000Z");
const demoServiceDate = "2026-12-10";
const transportRecords = [
  ...students.map((student) => ({ type: "students", data: { ...student, status: "Active" } })),
  ...drivers.map((driver) => ({ type: "drivers", data: driver })),
  ...buses.map((bus) => ({ type: "buses", data: bus })),
  ...routes.map((route) => ({ type: "routes", data: route })),
  ...schedules.map((schedule) => ({ type: "schedules", data: schedule })),
  ...payments.map((payment) => ({ type: "payments", data: payment })),
  ...attendance.map((entry) => ({ type: "attendance", data: entry })),
  ...journeys.map((journey) => ({ type: "journeys", data: journey })),
  ...notifications.map((notice) => ({ type: "notifications", data: { ...notice, createdAt: notice.createdAt || notificationTime.toISOString() } })),
];

const accountDefinitions = [
  { role: "admin", email: "demo.admin@iobm.edu.pk", name: "Sara Khan" },
  ...students.map((student) => ({
    role: "student",
    email: student.email,
    name: student.name,
    studentId: student.id,
    area: student.area,
    profile: student,
  })),
  ...drivers.map((driver) => ({
    role: "driver",
    email: driver.email,
    name: driver.name,
    driverId: driver.id,
    area: driver.area,
    profile: driver,
  })),
];



async function provisionDemoAccounts() {
  const accountsByEmail = new Map();
  const demoPassword = process.env.DEMO_ACCOUNT_PASSWORD;

  if (typeof demoPassword !== "string" || demoPassword.length < 8) {
    throw new Error(
      "Set DEMO_ACCOUNT_PASSWORD in the private environment to create demo accounts."
    );
  }

  const passwordHash = await bcrypt.hash(demoPassword, 12);

  for (const definition of accountDefinitions) {
    let account = await Account.findOne({
      email: definition.email,
    }).select("+passwordHash");

    if (account && account.role !== definition.role) {
      throw new Error(
        `Demo account ${definition.email} already exists with a different role.`
      );
    }

    if (account) {
      const expectedId =
        definition.role === "student"
          ? definition.studentId
          : definition.role === "driver"
            ? definition.driverId
            : null;

      const actualId =
        definition.role === "student"
          ? account.studentId
          : definition.role === "driver"
            ? account.driverId
            : null;

      if (
        account.name !== definition.name ||
        (expectedId !== null && actualId !== expectedId)
      ) {
        throw new Error(
          `Identity mismatch for demo account ${definition.email}. Manual review required.`
        );
      }

      const passwordMatches =
        typeof account.passwordHash === "string" &&
        await bcrypt.compare(demoPassword, account.passwordHash);

      if (!passwordMatches || !account.active) {
        account.passwordHash = passwordHash;
        account.active = true;
        await account.save();
      }
    } else {
      try {
        account = await Account.create({
          ...definition,
          passwordHash,
          active: true,
        });
      } catch (error) {
        if (error.code !== 11000) throw error;

        account = await Account.findOne({
          email: definition.email,
        }).select("+passwordHash");

        if (
          !account ||
          account.role !== definition.role ||
          account.name !== definition.name
        ) {
          throw new Error(
            `Could not safely provision demo account ${definition.email}.`
          );
        }

        const expectedId =
          definition.role === "student"
            ? definition.studentId
            : definition.role === "driver"
              ? definition.driverId
              : null;

        const actualId =
          definition.role === "student"
            ? account.studentId
            : definition.role === "driver"
              ? account.driverId
              : null;

        if (expectedId !== null && actualId !== expectedId) {
          throw new Error(
            `Identity mismatch for demo account ${definition.email}.`
          );
        }

        account.passwordHash = passwordHash;
        account.active = true;
        await account.save();
      }
    }

    accountsByEmail.set(definition.email, account);
  }

  console.log("Demo accounts provisioned successfully.");
  return accountsByEmail;
}


      const passwordMatches =
        typeof account.passwordHash === "string" &&
        await bcrypt.compare(demoPassword, account.passwordHash);

      if (!passwordMatches || !account.active) {
        account.passwordHash = passwordHash;
        account.active = true;
        await account.save();
      }

      if (definition.role === "student") {
        account.approvalStatus = "Approved";
        await account.save();
      }
    } else {
      try {
        account = await Account.create({
          ...definition,
          passwordHash,
          active: true,
          ...(definition.role === "student"
            ? { approvalStatus: "Approved" }
            : {}),
        });
      } catch (error) {
        if (error.code !== 11000) throw error;

        account = await Account.findOne({
          email: definition.email,
        }).select("+passwordHash");

        if (!account || account.role !== definition.role) {
          throw new Error(
            `Could not safely provision demo account ${definition.email}.`
          );
        }
      }
    }

    accountsByEmail.set(definition.email, account);
  }

  console.log("Demo accounts provisioned successfully.");
  return accountsByEmail;
}

async function seedDemoData() {
  const accountsByEmail = await provisionDemoAccounts();
  for (const record of transportRecords) {
    const recordId = record.data.id;
    await TransportRecord.findOneAndUpdate(
      { type: record.type, recordId },
      { $setOnInsert: { data: record.data } },
      { upsert: true, setDefaultsOnInsert: true },
    );
  }

  const accountsByStudentId = new Map(
    students.map((student) => [student.id, accountsByEmail.get(student.email)]),
  );
  const demoAdmin = accountsByEmail.get("demo.admin@iobm.edu.pk");
  for (const bus of buses) {
    for (const [scheduleId, plan] of Object.entries(bus.seatPlans || {})) {
      for (const [section, status] of [["pending", "Pending"], ["reserved", "Approved"], ["occupied", "Occupied"]]) {
        for (const [seatNumber, owner] of Object.entries(plan[section] || {})) {
          const student = students.find((entry) => entry.id === owner.studentId);
          const account = accountsByStudentId.get(owner.studentId);
          if (!student || !account) throw new Error(`No demo student is configured for seat owner ${owner.studentId}.`);
          const slotId = `${bus.id}:${scheduleId}:${seatNumber}`;
          const reservation = {
            slotId,
            busId: bus.id,
            scheduleId,
            seatNumber: Number(seatNumber),
            studentId: student.id,
            studentName: student.name,
            status,
            requestedBy: account.id,
            activeStudentScheduleKey: `${student.id}:${scheduleId}`,
            ...(status === "Approved" || status === "Occupied" ? { reviewedBy: demoAdmin.id, reviewedAt: notificationTime } : {}),
            ...(status === "Occupied" ? { occupiedAt: notificationTime } : {}),
          };
          await Reservation.findOneAndUpdate(
            { slotId },
            { $setOnInsert: reservation },
            { upsert: true, setDefaultsOnInsert: true },
          );
        }
      }
    }
  }

  for (const entry of attendance) {
    const student = students.find((candidate) => candidate.id === entry.studentId);
    if (!student) throw new Error(`No demo student is configured for attendance ${entry.studentId}.`);
    const driver = drivers.find((candidate) => candidate.busId === student.busId);
    const markingAccount = driver && accountsByEmail.get(driver.email);
    await Attendance.findOneAndUpdate(
      { studentId: student.id, scheduleId: student.scheduleId, serviceDate: demoServiceDate },
      {
        $setOnInsert: {
          studentId: student.id,
          studentName: student.name,
          busId: student.busId,
          scheduleId: student.scheduleId,
          serviceDate: demoServiceDate,
          status: entry.status,
          markedBy: markingAccount?.id || demoAdmin.id,
        },
      },
      { upsert: true, setDefaultsOnInsert: true },
    );
  }

  for (const notice of notifications) {
    await Notification.findOneAndUpdate(
      { notificationId: notice.id },
      {
        $setOnInsert: {
          notificationId: notice.id,
          title: notice.title,
          body: notice.body,
          category: notice.category,
          roles: notice.roles,
          studentId: notice.studentId || "",
          busId: notice.id === "notice-demo-bus" || notice.id === "notice-demo-driver" ? "bus-gulshan" : "",
          readBy: [],
          createdAt: new Date(notice.createdAt),
        },
      },
      { upsert: true, setDefaultsOnInsert: true },
    );
  }

  for (const entry of demoMessages) {
    const sender = accountsByEmail.get(entry.senderEmail);
    if (!sender) throw new Error(`No demo account is configured for ${entry.senderEmail}.`);
    const exists = await ChatMessage.exists({ area: entry.area, senderId: sender.id, text: entry.text });
    if (exists) continue;
    await ChatMessage.create({
      area: entry.area,
      senderId: sender.id,
      senderName: sender.name,
      text: entry.text,
      createdAt: new Date(Date.now() - entry.minutesAgo * 60 * 1000),
    });
  }
}

module.exports = { accountDefinitions, provisionDemoAccounts, seedDemoData };
