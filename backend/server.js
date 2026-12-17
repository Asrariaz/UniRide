
const http = require("node:http");
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const path = require("node:path");

require("dotenv").config({ path: path.join(__dirname, ".env") });
require("dotenv").config({
  path: path.join(__dirname, ".env.local"),
  override: true,
});

const Account = require("./models/Account");
const Attendance = require("./models/Attendance");
const ChatMessage = require("./models/ChatMessage");
const Notification = require("./models/Notification");
const Reservation = require("./models/Reservation");
const StudentApplication = require("./models/StudentApplication");
const TransportRecord = require("./models/TransportRecord");

const { authenticate, requireRole } = require("./middleware/auth");
const { seedDemoData } = require("./demoSeed");

const app = express();
const server = http.createServer(app);

const defaultClientOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5174",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
  "https://uni-ride-lovat.vercel.app",
].join(",");

const allowedOrigins = [...new Set(
  `${defaultClientOrigins},${process.env.CLIENT_ORIGIN || ""}`
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
)];

const transportTypes = new Set([
  "students",
  "drivers",
  "buses",
  "routes",
  "schedules",
  "payments",
  "attendance",
  "journeys",
  "notifications",
  "unauthorizedAttempts",
]);

const emailPattern = /^[^\s@]+@iobm\.edu\.pk$/i;

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "4mb" }));

app.get("/", (req, res) => {
  res.send("UniRide Backend is Running!");
});

function publicAccount(account) {
  return {
    id: account.id,
    role: account.role,
    email: account.email,
    name: account.name,
    active: account.active,
    studentId: account.studentId,
    driverId: account.driverId,
    area: account.area,
    profile: account.profile,
    createdAt: account.createdAt,
  };
}

function issueToken(account) {
  return jwt.sign(
    { sub: account.id },
    process.env.JWT_SECRET,
    { expiresIn: "12h" }
  );
}

function canAccessArea(account, area) {
  return (
    account.role === "admin" ||
    account.area === area ||
    account.profile?.area === area
  );
}

function isValidRecordType(type) {
  return transportTypes.has(type);
}

function normalizePakistaniPhone(phone) {
  const compact = phone.trim().replace(/[\s()-]/g, "");

  const mobile = /^03\d{9}$/.test(compact)
    ? compact.slice(1)
    : /^\+?923\d{9}$/.test(compact)
      ? compact.replace(/^\+?92/, "")
      : null;

  if (!mobile) return null;

  return `+92 ${mobile.slice(0, 3)} ${mobile.slice(3, 6)} ${mobile.slice(6)}`;
}

app.get(["/api", "/api/health"], (req, res) => {
  const connected = mongoose.connection.readyState === 1;

  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "database_unavailable",
  });
});

// AUTHENTICATION

app.post("/api/auth/login", async (req, res) => {
  const { role, email, password } = req.body || {};

  if (
    !["student", "driver", "admin"].includes(role) ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    return res.status(400).json({
      error: "Choose an account role and enter your email and password.",
    });
  }

  const account = await Account.findOne({
    role,
    email: email.trim().toLowerCase(),
  }).select("+passwordHash");

  if (
    !account ||
    !account.active ||
    !(await bcrypt.compare(password, account.passwordHash))
  ) {
    return res.status(401).json({
      error: "The email or password is not valid for this role.",
    });
  }

  return res.json({
    token: issueToken(account),
    user: publicAccount(account),
  });
});

app.get("/api/auth/me", authenticate, (req, res) => {
  res.json({ user: publicAccount(req.account) });
});

// STUDENT APPLICATIONS

app.post("/api/applications", async (req, res) => {
  const { email, password, profile } = req.body || {};

  const normalizedEmail =
    typeof email === "string" ? email.trim().toLowerCase() : "";

  const validProfile =
    profile && typeof profile === "object" && !Array.isArray(profile);

  const studentId =
    validProfile && typeof profile.id === "string"
      ? profile.id.trim().toUpperCase()
      : validProfile && typeof profile.studentId === "string"
        ? profile.studentId.trim().toUpperCase()
        : "";

  const phone =
    validProfile && typeof profile.phone === "string"
      ? normalizePakistaniPhone(profile.phone)
      : null;

  const semester = validProfile ? Number(profile.semester) : NaN;
  const fields = {};

  if (!emailPattern.test(normalizedEmail)) {
    fields.email = "Use your authorized @iobm.edu.pk email address.";
  }

  if (typeof password !== "string" || password.length < 8) {
    fields.password = "Use at least 8 characters.";
  }

  if (!validProfile) {
    fields.profile = "Provide your student registration details.";
  } else {
    if (typeof profile.name !== "string" || !profile.name.trim()) {
      fields.name = "Enter your full name.";
    }

    if (!/^IOBM-\d{2}-\d{3}$/.test(studentId)) {
      fields.studentId = "Use the format IOBM-24-118.";
    }

    if (!phone) {
      fields.phone =
        "Enter a Pakistani mobile number, such as 0300 123 4567 or +92 300 123 4567.";
    }

    if (
      typeof profile.department !== "string" ||
      !profile.department.trim()
    ) {
      fields.department = "Enter your department.";
    }

    if (!Number.isInteger(semester) || semester < 1 || semester > 12) {
      fields.semester = "Choose a semester from 1 to 12.";
    }

    if (typeof profile.area !== "string" || !profile.area.trim()) {
      fields.area = "Choose your residential area.";
    }

    if (
      typeof profile.pickupPoint !== "string" ||
      !profile.pickupPoint.trim()
    ) {
      fields.pickupPoint = "Choose your pickup point.";
    }

    if (
      profile.scheduleId !== undefined &&
      typeof profile.scheduleId !== "string"
    ) {
      fields.scheduleId =
        "Choose a valid schedule or leave it blank to select later.";
    }
  }

  if (Object.keys(fields).length) {
    return res.status(400).json({
      error: "Please correct the student application details.",
      fields,
    });
  }

  if (await Account.exists({ email: normalizedEmail })) {
    return res.status(409).json({
      error: "An account with this email already exists.",
    });
  }

  if (await Account.exists({ role: "student", studentId })) {
    return res.status(409).json({
      error: "An account with this student ID already exists.",
    });
  }

  const pending = await StudentApplication.exists({
    email: normalizedEmail,
    status: "pending",
  });

  if (pending) {
    return res.status(409).json({
      error: "An application for this email is already pending review.",
    });
  }

  if (
    await StudentApplication.exists({
      status: "pending",
      $or: [
        { "profile.id": studentId },
        { "profile.studentId": studentId },
      ],
    })
  ) {
    return res.status(409).json({
      error: "An application for this student ID is already pending review.",
    });
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const studentProfile = Object.fromEntries(
    [
      "id",
      "name",
      "email",
      "phone",
      "department",
      "semester",
      "area",
      "pickupPoint",
      "scheduleId",
    ]
      .filter((key) =>
        Object.prototype.hasOwnProperty.call(profile, key)
      )
      .map((key) => [key, profile[key]])
  );

  studentProfile.id = studentId;
  studentProfile.name = profile.name.trim();
  studentProfile.email = normalizedEmail;
  studentProfile.phone = phone;
  studentProfile.semester = semester;

  if (
    typeof studentProfile.scheduleId !== "string" ||
    !studentProfile.scheduleId.trim()
  ) {
    delete studentProfile.scheduleId;
  } else {
    studentProfile.scheduleId = studentProfile.scheduleId.trim();
  }

  const application = await StudentApplication.create({
    email: normalizedEmail,
    passwordHash,
    profile: studentProfile,
  });

  return res.status(202).json({
    message:
      "Your student application has been submitted for administrator review.",
    applicationId: application.id,
    status: application.status,
  });
});

// TRANSPORT DATA

app.get("/api/transport", authenticate, async (req, res) => {
  const records = await TransportRecord.find().lean();

  const accounts = await Account.find({
    role: { $in: ["student", "driver"] },
    active: true,
  });

  const [
    reservations,
    persistedAttendance,
    persistedNotifications,
  ] = await Promise.all([
    Reservation.find().lean(),
    Attendance.find().lean(),
    Notification.find().sort({ createdAt: -1 }).lean(),
  ]);

  const transport = Object.fromEntries(
    [...transportTypes].map((type) => [type, []])
  );

  records.forEach(({ type, recordId, data }) => {
    transport[type].push({
      ...data,
      id: data.id || recordId,
    });
  });

  accounts.forEach((account) => {
    const type = account.role === "student" ? "students" : "drivers";

    const id =
      account.role === "student"
        ? account.studentId
        : account.driverId;

    if (!id || transport[type].some((record) => record.id === id)) {
      return;
    }

    transport[type].push({
      ...account.profile,
      id,
      name: account.name,
      email: account.email,
      area: account.area || account.profile?.area || "",
      status: account.profile?.status || "Active",
    });
  });

  for (const bus of transport.buses) {
    for (const scheduleId of Object.keys(bus.seatPlans || {})) {
      bus.seatPlans[scheduleId] =
        bus.seatPlans[scheduleId] || {
          occupied: {},
          reserved: {},
          pending: {},
        };
    }
  }

  for (const reservation of reservations) {
    const bus = transport.buses.find(
      (entry) => entry.id === reservation.busId
    );

    if (!bus) continue;

    const scheduleId = reservation.scheduleId;

    bus.seatPlans[scheduleId] =
      bus.seatPlans[scheduleId] || {
        occupied: {},
        reserved: {},
        pending: {},
      };

    const section =
      reservation.status === "Occupied"
        ? "occupied"
        : reservation.status === "Approved"
          ? "reserved"
          : reservation.status === "Pending"
            ? "pending"
            : null;

    if (!section) continue;

    bus.seatPlans[scheduleId][section][
      String(reservation.seatNumber)
    ] = {
      studentId: reservation.studentId,
      name: reservation.studentName,
    };
  }

  transport.attendance = persistedAttendance.map((entry) => ({
    id: entry._id.toString(),
    studentId: entry.studentId,
    status: entry.status,
  }));

  transport.notifications = persistedNotifications.map((entry) => ({
    id: entry.notificationId,
    title: entry.title,
    body: entry.body,
    category: entry.category,
    roles: entry.roles,
    studentId: entry.studentId || undefined,
    read: entry.readBy.some(
      (accountId) => accountId.toString() === req.account.id
    ),
    createdAt: entry.createdAt,
  }));

  if (req.account.role === "student") {
    const student = transport.students.find(
      (entry) => entry.id === req.account.studentId
    );

    const busIds = new Set(
      transport.buses
        .filter((bus) => bus.id === student?.busId)
        .map((bus) => bus.id)
    );

    const routeIds = new Set(
      transport.buses
        .filter((bus) => busIds.has(bus.id))
        .map((bus) => bus.routeId)
    );

    transport.students = transport.students.filter(
      (entry) => entry.id === req.account.studentId
    );

    transport.drivers = transport.drivers.filter(
      (entry) => busIds.has(entry.busId)
    );

    transport.buses = transport.buses.filter(
      (entry) => busIds.has(entry.id)
    );

    transport.routes = transport.routes.filter(
      (entry) => routeIds.has(entry.id)
    );

    transport.schedules = transport.schedules.filter(
      (entry) =>
        !entry.buses || entry.buses.some((id) => busIds.has(id))
    );

    transport.payments = transport.payments.filter(
      (entry) => entry.studentId === req.account.studentId
    );

    transport.attendance = transport.attendance.filter(
      (entry) => entry.studentId === req.account.studentId
    );

    transport.journeys = transport.journeys.filter(
      (entry) => entry.studentId === req.account.studentId
    );

    transport.notifications = transport.notifications.filter(
      (entry) =>
        !entry.studentId ||
        entry.studentId === req.account.studentId
    );

    transport.unauthorizedAttempts = [];
  } else if (req.account.role === "driver") {
    const busIds = new Set(
      transport.buses
        .filter((bus) => bus.driverId === req.account.driverId)
        .map((bus) => bus.id)
    );

    const routeIds = new Set(
      transport.buses
        .filter((bus) => busIds.has(bus.id))
        .map((bus) => bus.routeId)
    );

    transport.drivers = transport.drivers.filter(
      (entry) => entry.id === req.account.driverId
    );

    transport.buses = transport.buses.filter(
      (entry) => busIds.has(entry.id)
    );

    transport.routes = transport.routes.filter(
      (entry) => routeIds.has(entry.id)
    );

    transport.schedules = transport.schedules.filter(
      (entry) =>
        !entry.buses || entry.buses.some((id) => busIds.has(id))
    );

    transport.students = transport.students.filter(
      (entry) => busIds.has(entry.busId)
    );

    transport.payments = [];

    transport.journeys = transport.journeys.filter(
      (entry) => busIds.has(entry.busId)
    );
  }

  return res.json({ transport });
});

// RESERVATIONS

function studentInBusSchedule(studentId, bus, scheduleId) {
  const plan = bus.data.seatPlans?.[scheduleId] || {
    occupied: {},
    reserved: {},
    pending: {},
  };

  return ["occupied", "reserved", "pending"].some((section) =>
    Object.values(plan[section] || {}).some(
      (owner) => owner.studentId === studentId
    )
  );
}

app.post(
  "/api/student/reservations",
  authenticate,
  requireRole("student"),
  async (req, res) => {
    const {
      busId,
      scheduleId,
      seatNumber,
      action = "request",
    } = req.body || {};

    if (
      typeof busId !== "string" ||
      typeof scheduleId !== "string" ||
      !Number.isInteger(Number(seatNumber))
    ) {
      return res.status(400).json({
        error: "Provide a bus, schedule, and integer seat number.",
      });
    }

    const seat = Number(seatNumber);

    const studentRecord = await TransportRecord.findOne({
      type: "students",
      recordId: req.account.studentId,
    }).lean();

    if (!studentRecord || studentRecord.data.busId !== busId) {
      return res.status(403).json({
        error: "You can only manage seats on your assigned bus.",
      });
    }

    if (!["request", "occupy", "vacate"].includes(action)) {
      return res.status(400).json({
        error: "Unsupported reservation action.",
      });
    }

    const session = await mongoose.startSession();

    try {
      await session.withTransaction(
        async () => {
          const bus = await TransportRecord.findOne({
            type: "buses",
            recordId: busId,
          }).session(session);

          if (!bus) {
            throw Object.assign(new Error("Bus not found."), {
              status: 404,
            });
          }

          if (seat < 1 || seat > bus.data.capacity) {
            throw Object.assign(
              new Error("Seat number is outside this bus capacity."),
              { status: 400 }
            );
          }

          const plan = bus.data.seatPlans?.[scheduleId] || {
            occupied: {},
            reserved: {},
            pending: {},
          };

          const slot = `${busId}:${scheduleId}:${seat}`;
          const activeKey = `${req.account.studentId}:${scheduleId}`;

          const claimedCount = [
            "occupied",
            "reserved",
            "pending",
          ].reduce(
            (sum, section) =>
              sum + Object.keys(plan[section] || {}).length,
            0
          );

          if (action === "vacate") {
            const owner = plan.occupied?.[String(seat)];

            if (owner?.studentId !== req.account.studentId) {
              throw Object.assign(
                new Error("You can only vacate your own occupied seat."),
                { status: 403 }
              );
            }

            await Reservation.updateMany(
              {
                busId,
                scheduleId,
                studentId: req.account.studentId,
                status: "Occupied",
              },
              {
                $set: {
                  status: "Cancelled",
                  activeStudentScheduleKey: undefined,
                  occupiedAt: null,
                },
              },
              { session }
            );

            delete plan.occupied[String(seat)];
          } else if (action === "occupy") {
            const conflicting = await Reservation.findOne({
              scheduleId,
              studentId: req.account.studentId,
              status: { $in: ["Approved", "Pending", "Occupied"] },
              slotId: { $ne: slot },
            }).session(session);

            if (
              studentInBusSchedule(
                req.account.studentId,
                bus,
                scheduleId
              ) &&
              !plan.reserved?.[String(seat)]?.studentId
            ) {
              throw Object.assign(
                new Error(
                  "You already have a reservation or occupied seat for this schedule."
                ),
                { status: 409 }
              );
            }

            if (conflicting) {
              throw Object.assign(
                new Error(
                  "You already have a conflicting seat claim for this schedule."
                ),
                { status: 409 }
              );
            }

            const owner = plan.occupied?.[String(seat)];

            if (owner) {
              throw Object.assign(
                new Error("That seat is already occupied."),
                { status: 409 }
              );
            }

            if (claimedCount >= bus.data.capacity) {
              throw Object.assign(
                new Error("This bus is at capacity."),
                { status: 409 }
              );
            }

            for (const section of [
              "occupied",
              "reserved",
              "pending",
            ]) {
              for (const [seatKey, claim] of Object.entries(
                plan[section] || {}
              )) {
                if (
                  claim.studentId === req.account.studentId &&
                  seatKey !== String(seat)
                ) {
                  delete plan[section][seatKey];
                }
              }
            }

            plan.occupied[String(seat)] = {
              studentId: req.account.studentId,
              name: req.account.name,
            };

            for (const section of ["reserved", "pending"]) {
              delete plan[section][String(seat)];
            }

            await Reservation.findOneAndUpdate(
              { slotId: slot },
              {
                $set: {
                  busId,
                  scheduleId,
                  seatNumber: seat,
                  studentId: req.account.studentId,
                  studentName: req.account.name,
                  status: "Occupied",
                  activeStudentScheduleKey: activeKey,
                  requestedBy: req.account.id,
                  occupiedAt: new Date(),
                },
              },
              {
                upsert: true,
                session,
                setDefaultsOnInsert: true,
              }
            );
          } else {
            if (claimedCount >= bus.data.capacity) {
              throw Object.assign(
                new Error(
                  "This bus is at capacity; no new reservation can be created."
                ),
                { status: 409 }
              );
            }

            if (
              plan.occupied?.[String(seat)] ||
              plan.reserved?.[String(seat)] ||
              plan.pending?.[String(seat)]
            ) {
              throw Object.assign(
                new Error("That seat is unavailable."),
                { status: 409 }
              );
            }

            const existingClaim = await Reservation.findOne({
              scheduleId,
              studentId: req.account.studentId,
              status: { $in: ["Approved", "Pending", "Occupied"] },
            }).session(session);

            if (existingClaim) {
              throw Object.assign(
                new Error(
                  "You already have a seat claim for this schedule."
                ),
                { status: 409 }
              );
            }

            plan.pending[String(seat)] = {
              studentId: req.account.studentId,
              name: req.account.name,
            };

            await Reservation.findOneAndUpdate(
              { slotId: slot },
              {
                $set: {
                  busId,
                  scheduleId,
                  seatNumber: seat,
                  studentId: req.account.studentId,
                  studentName: req.account.name,
                  status: "Pending",
                  activeStudentScheduleKey: activeKey,
                  requestedBy: req.account.id,
                  reviewedBy: null,
                  reviewedAt: null,
                  occupiedAt: null,
                },
                $setOnInsert: {
                  slotId: slot,
                },
              },
              {
                upsert: true,
                session,
                setDefaultsOnInsert: true,
              }
            );
          }

          bus.data = {
            ...bus.data,
            seatPlans: {
              ...bus.data.seatPlans,
              [scheduleId]: plan,
            },
          };

          bus.markModified("data");
          await bus.save({ session });
        },
        { readPreference: "primary" }
      );

      const message =
        action === "request"
          ? "Seat request saved."
          : action === "occupy"
            ? "Seat occupancy saved."
            : "Seat vacated.";

      return res.json({ message });
    } catch (error) {
      if (error.status) {
        return res.status(error.status).json({
          error: error.message,
        });
      }

      throw error;
    } finally {
      await session.endSession();
    }
  }
);

// ADMIN RESERVATIONS

app.patch(
  "/api/admin/reservations/:slotId",
  authenticate,
  requireRole("admin"),
  async (req, res) => {
    const [busId, scheduleId, seatNumber] =
      req.params.slotId.split(":");

    const { approve } = req.body || {};

    if (
      typeof approve !== "boolean" ||
      !busId ||
      !scheduleId ||
      !Number.isInteger(Number(seatNumber))
    ) {
      return res.status(400).json({
        error:
          "Provide approve as true or false for a valid reservation slot.",
      });
    }

    const session = await mongoose.startSession();

    try {
      await session.withTransaction(
        async () => {
          const reservation = await Reservation.findOne({
            busId,
            scheduleId,
            seatNumber: Number(seatNumber),
            status: "Pending",
          }).session(session);

          if (!reservation) {
            throw Object.assign(
              new Error("This reservation request is no longer pending."),
              { status: 404 }
            );
          }

          const bus = await TransportRecord.findOne({
            type: "buses",
            recordId: busId,
          }).session(session);

          if (!bus) {
            throw Object.assign(new Error("Bus not found."), {
              status: 404,
            });
          }

          const plan = bus.data.seatPlans?.[scheduleId] || {
            occupied: {},
            reserved: {},
            pending: {},
          };

          plan.occupied = plan.occupied || {};
          plan.reserved = plan.reserved || {};
          plan.pending = plan.pending || {};

          if (approve) {
            const seatClaim =
              plan.occupied?.[String(seatNumber)] ||
              plan.reserved?.[String(seatNumber)];

            if (seatClaim) {
              throw Object.assign(
                new Error("That seat is already assigned."),
                { status: 409 }
              );
            }

            const otherClaim = await Reservation.findOne({
              scheduleId,
              studentId: reservation.studentId,
              status: { $in: ["Approved", "Occupied"] },
              slotId: { $ne: reservation.slotId },
            }).session(session);

            if (otherClaim) {
              throw Object.assign(
                new Error(
                  "This student already has another active seat claim."
                ),
                { status: 409 }
              );
            }

            delete plan.pending[String(seatNumber)];

            plan.reserved[String(seatNumber)] = {
              studentId: reservation.studentId,
              name: reservation.studentName,
            };

            reservation.status = "Approved";
            reservation.activeStudentScheduleKey =
              `${reservation.studentId}:${scheduleId}`;
            reservation.reviewedBy = req.account.id;
            reservation.reviewedAt = new Date();
          } else {
            delete plan.pending[String(seatNumber)];

            reservation.status = "Rejected";
            reservation.activeStudentScheduleKey = undefined;
            reservation.reviewedBy = req.account.id;
            reservation.reviewedAt = new Date();
          }

          bus.data = {
            ...bus.data,
            seatPlans: {
              ...bus.data.seatPlans,
              [scheduleId]: plan,
            },
          };

          bus.markModified("data");

          await bus.save({ session });
          await reservation.save({ session });

          await Notification.create(
            [
              {
                notificationId:
                  `notice-reservation-${reservation.slotId}-${Date.now()}`,
                title: approve
                  ? "Seat reservation confirmed"
                  : "Seat reservation declined",
                body:
                  `Seat ${seatNumber} on ${bus.data.code} was ${
                    approve ? "approved" : "declined"
                  }.`,
                category: "Seat",
                roles: ["student", "admin"],
                studentId: reservation.studentId,
                busId,
                createdBy: req.account.id,
              },
            ],
            { session }
          );
        },
        { readPreference: "primary" }
      );

      return res.json({
        message: approve
          ? "Reservation approved."
          : "Reservation rejected.",
      });
    } catch (error) {
      if (error.status) {
        return res.status(error.status).json({
          error: error.message,
        });
      }

      throw error;
    } finally {
      await session.endSession();
    }
  }
);

// NOTIFICATIONS

app.patch(
  "/api/notifications/:id/read",
  authenticate,
  async (req, res) => {
    if (typeof req.body?.read !== "boolean") {
      return res.status(400).json({
        error: "Provide read as true or false.",
      });
    }

    const notification = await Notification.findOne({
      notificationId: req.params.id,
    });

    if (!notification) {
      return res.status(404).json({
        error: "Notification not found.",
      });
    }

    if (
      notification.roles.includes("student") &&
      notification.studentId &&
      req.account.role === "student" &&
      notification.studentId !== req.account.studentId
    ) {
      return res.status(403).json({
        error: "This notification is not assigned to you.",
      });
    }

    if (req.body.read) {
      await Notification.updateOne(
        { _id: notification.id },
        { $addToSet: { readBy: req.account.id } }
      );
    } else {
      await Notification.updateOne(
        { _id: notification.id },
        { $pull: { readBy: req.account.id } }
      );
    }

    return res.json({
      notificationId: notification.notificationId,
      read: req.body.read,
    });
  }
);

app.patch(
  "/api/notifications/read-all",
  authenticate,
  async (req, res) => {
    const query = { roles: req.account.role };

    if (req.account.role === "student") {
      query.$or = [
        { studentId: "" },
        { studentId: req.account.studentId },
      ];
    }

    await Notification.updateMany(
      query,
      { $addToSet: { readBy: req.account.id } }
    );

    return res.json({
      message: "Notifications marked as read.",
    });
  }
);

app.post("/api/notifications", authenticate, async (req, res) => {
  const {
    title,
    body,
    category = "System",
    roles = [req.account.role],
    studentId = "",
    busId = "",
  } = req.body || {};

  if (
    typeof title !== "string" ||
    !title.trim() ||
    typeof body !== "string" ||
    !body.trim() ||
    !Array.isArray(roles) ||
    roles.length === 0 ||
    roles.some(
      (role) => !["student", "driver", "admin"].includes(role)
    )
  ) {
    return res.status(400).json({
      error: "Provide a title, body, and valid notification roles.",
    });
  }

  if (
    req.account.role === "student" &&
    !roles.every((role) => role === "admin")
  ) {
    return res.status(403).json({
      error:
        "Students may only create administrator support notifications.",
    });
  }

  if (
    req.account.role === "driver" &&
    roles.some((role) => role === "student")
  ) {
    return res.status(403).json({
      error: "Drivers cannot target student notifications directly.",
    });
  }

  const notification = await Notification.create({
    notificationId: `notice-${req.account.id}-${Date.now()}`,
    title: title.trim(),
    body: body.trim(),
    category:
      typeof category === "string" ? category.trim() : "System",
    roles,
    studentId: typeof studentId === "string" ? studentId : "",
    busId: typeof busId === "string" ? busId : "",
    readBy: [],
    createdBy: req.account.id,
  });

  return res.status(201).json({
    notificationId: notification.notificationId,
  });
});

app.patch(
  "/api/notifications/:id",
  authenticate,
  requireRole("admin"),
  async (req, res) => {
    const { title, body, category } = req.body || {};

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof body !== "string" ||
      !body.trim()
    ) {
      return res.status(400).json({
        error: "Provide a non-empty notification title and body.",
      });
    }

    const notification = await Notification.findOneAndUpdate(
      { notificationId: req.params.id },
      {
        $set: {
          title: title.trim(),
          body: body.trim(),
          ...(typeof category === "string" && category.trim()
            ? { category: category.trim() }
            : {}),
        },
      },
      { new: true, runValidators: true }
    );

    if (!notification) {
      return res.status(404).json({
        error: "Notification not found.",
      });
    }

    return res.json({
      notificationId: notification.notificationId,
    });
  }
);

app.delete(
  "/api/notifications/:id",
  authenticate,
  requireRole("admin"),
  async (req, res) => {
    const notification = await Notification.findOneAndDelete({
      notificationId: req.params.id,
    });

    if (!notification) {
      return res.status(404).json({
        error: "Notification not found.",
      });
    }

    return res.status(204).end();
  }
);

// DRIVER ATTENDANCE

app.put(
  "/api/driver/attendance",
  authenticate,
  requireRole("driver"),
  async (req, res) => {
    const { studentId, scheduleId, status } = req.body || {};

    if (
      !["Present", "Absent", "Excused"].includes(status) ||
      typeof studentId !== "string" ||
      typeof scheduleId !== "string"
    ) {
      return res.status(400).json({
        error:
          "Provide a student, schedule, and valid attendance status.",
      });
    }

    const bus = await TransportRecord.findOne({
      type: "buses",
      "data.driverId": req.account.driverId,
    }).lean();

    const student = await TransportRecord.findOne({
      type: "students",
      recordId: studentId,
    }).lean();

    if (
      !bus ||
      !student ||
      student.data.busId !== bus.recordId ||
      student.data.scheduleId !== scheduleId
    ) {
      return res.status(403).json({
        error:
          "This student is not assigned to your bus and schedule.",
      });
    }

    const serviceDate = new Date().toISOString().slice(0, 10);

    const attendance = await Attendance.findOneAndUpdate(
      { studentId, scheduleId, serviceDate },
      {
        $set: {
          studentId,
          studentName: student.data.name,
          busId: bus.recordId,
          scheduleId,
          serviceDate,
          status,
          markedBy: req.account.id,
        },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
        runValidators: true,
      }
    );

    return res.json({
      attendance: {
        id: attendance.id,
        studentId,
        status,
        serviceDate,
      },
    });
  }
);

// DRIVER TRIPS

app.patch(
  "/api/driver/trips/:busId/:action",
  authenticate,
  requireRole("driver"),
  async (req, res) => {
    const { busId, action } = req.params;

    if (
      ![
        "start",
        "pause",
        "resume",
        "reset",
        "end",
        "arrive",
        "depart",
      ].includes(action)
    ) {
      return res.status(400).json({
        error: "Unsupported journey action.",
      });
    }

    const bus = await TransportRecord.findOne({
      type: "buses",
      recordId: busId,
    });

    if (!bus || bus.data.driverId !== req.account.driverId) {
      return res.status(403).json({
        error: "This bus is not assigned to your driver account.",
      });
    }

    const gps = {
      ...(bus.data.gps || {
        progress: 0,
        running: false,
        status: "Stopped",
        speed: 0,
        stopIndex: 0,
      }),
    };

    if (["start", "resume"].includes(action)) {
      gps.running = true;
      gps.status = "On Route";
      gps.speed = 32;
      gps.progress = gps.progress >= 1 ? 0 : gps.progress;
    }

    if (action === "pause") {
      gps.running = false;
      gps.status = "Paused";
      gps.speed = 0;
    }

    if (action === "reset") {
      gps.running = false;
      gps.status = "Stopped";
      gps.speed = 0;
      gps.progress = 0;
      gps.stopIndex = 0;
    }

    if (action === "end") {
      gps.running = false;
      gps.status = "Journey Completed";
      gps.speed = 0;
      gps.progress = 1;
    }

    if (action === "arrive") {
      gps.running = false;
      gps.status = "Stopped";
      gps.speed = 0;
    }

    if (action === "depart") {
      gps.running = true;
      gps.status = "On Route";
      gps.speed = 20;
      gps.stopIndex = Math.min(
        gps.stopIndex + 1,
        (bus.data.routeStops?.length || 5) - 1
      );
    }

    bus.data = {
      ...bus.data,
      status: gps.status,
      gps,
    };

    await bus.save();

    await Notification.create({
      notificationId: `notice-trip-${busId}-${Date.now()}`,
      title:
        action === "end"
          ? "Journey completed"
          : `Journey ${action}`,
      body: `${bus.data.code} trip status changed to ${gps.status}.`,
      category: "Journey",
      roles: ["student", "driver", "admin"],
      busId,
      createdBy: req.account.id,
    });

    return res.json({
      bus: {
        id: bus.recordId,
        status: gps.status,
        gps,
      },
    });
  }
);

// UNAUTHORIZED BOARDING ATTEMPTS

app.post(
  "/api/student/unauthorized-attempt",
  authenticate,
  requireRole("student"),
  async (req, res) => {
    const { busId, seatNumber } = req.body || {};

    if (typeof busId !== "string") {
      return res.status(400).json({
        error: "Provide a bus.",
      });
    }

    await TransportRecord.create({
      type: "unauthorizedAttempts",
      recordId: `attempt-${req.account.studentId}-${Date.now()}`,
      data: {
        busId,
        busCode:
          (
            await TransportRecord.findOne({
              type: "buses",
              recordId: busId,
            }).lean()
          )?.data.code || busId,
        seatNumber: Number.isInteger(Number(seatNumber))
          ? Number(seatNumber)
          : null,
        attemptedBy: req.account.studentId,
        time: new Date().toISOString(),
        status: "Rejected",
      },
    });

    return res.status(201).json({
      message:
        "Unauthorized boarding attempt was rejected and recorded.",
    });
  }
);

// ADMIN REPORTS

app.get(
  "/api/admin/reports",
  authenticate,
  requireRole("admin"),
  async (req, res) => {
    const [
      studentsByArea,
      paymentSummary,
      busOccupancy,
      routeStudentCount,
      attendanceSummary,
    ] = await Promise.all([
      TransportRecord.aggregate([
        { $match: { type: "students" } },
        {
          $group: {
            _id: { $ifNull: ["$data.area", "Unassigned"] },
            studentCount: { $sum: 1 },
          },
        },
        { $sort: { studentCount: -1, _id: 1 } },
      ]),

      TransportRecord.aggregate([
        { $match: { type: "payments" } },
        {
          $group: {
            _id: null,
            totalPayments: { $sum: 1 },
            totalAmount: {
              $sum: { $ifNull: ["$data.amount", 0] },
            },
            approvedPayments: {
              $sum: {
                $cond: [
                  { $eq: ["$data.status", "Approved"] },
                  1,
                  0,
                ],
              },
            },
            approvedAmount: {
              $sum: {
                $cond: [
                  { $eq: ["$data.status", "Approved"] },
                  { $ifNull: ["$data.amount", 0] },
                  0,
                ],
              },
            },
            pendingPayments: {
              $sum: {
                $cond: [
                  { $eq: ["$data.status", "Pending"] },
                  1,
                  0,
                ],
              },
            },
            pendingAmount: {
              $sum: {
                $cond: [
                  { $eq: ["$data.status", "Pending"] },
                  { $ifNull: ["$data.amount", 0] },
                  0,
                ],
              },
            },
            rejectedPayments: {
              $sum: {
                $cond: [
                  { $eq: ["$data.status", "Rejected"] },
                  1,
                  0,
                ],
              },
            },
          },
        },
        {
          $project: {
            _id: 0,
            totalPayments: 1,
            totalAmount: 1,
            approvedPayments: 1,
            approvedAmount: 1,
            pendingPayments: 1,
            pendingAmount: 1,
            rejectedPayments: 1,
          },
        },
      ]),

      TransportRecord.aggregate([
        { $match: { type: "buses" } },
        {
          $project: {
            busId: "$recordId",
            code: "$data.code",
            capacity: { $ifNull: ["$data.capacity", 0] },
            plans: {
              $objectToArray: {
                $ifNull: ["$data.seatPlans", {}],
              },
            },
          },
        },
        { $unwind: "$plans" },
        {
          $project: {
            busId: 1,
            code: 1,
            scheduleId: "$plans.k",
            capacity: 1,
            occupied: {
              $size: {
                $objectToArray: {
                  $ifNull: ["$plans.v.occupied", {}],
                },
              },
            },
            reserved: {
              $size: {
                $objectToArray: {
                  $ifNull: ["$plans.v.reserved", {}],
                },
              },
            },
            pending: {
              $size: {
                $objectToArray: {
                  $ifNull: ["$plans.v.pending", {}],
                },
              },
            },
          },
        },
        {
          $project: {
            busId: 1,
            code: 1,
            scheduleId: 1,
            occupied: 1,
            reserved: 1,
            pending: 1,
            capacity: 1,
            utilizationPercent: {
              $cond: [
                { $gt: ["$capacity", 0] },
                {
                  $round: [
                    {
                      $multiply: [
                        {
                          $divide: [
                            {
                              $add: [
                                "$occupied",
                                "$reserved",
                                "$pending",
                              ],
                            },
                            "$capacity",
                          ],
                        },
                        100,
                      ],
                    },
                    2,
                  ],
                },
                0,
              ],
            },
          },
        },
        { $sort: { code: 1, scheduleId: 1 } },
      ]),

      TransportRecord.aggregate([
        { $match: { type: "students" } },
        {
          $group: {
            _id: { $ifNull: ["$data.routeId", "Unassigned"] },
            studentCount: { $sum: 1 },
          },
        },
        { $sort: { studentCount: -1, _id: 1 } },
      ]),

      Attendance.aggregate([
        {
          $group: {
            _id: {
              scheduleId: "$scheduleId",
              status: "$status",
            },
            count: { $sum: 1 },
          },
        },
        {
          $sort: {
            "_id.scheduleId": 1,
            "_id.status": 1,
          },
        },
      ]),
    ]);

    return res.json({
      reports: {
        studentsByArea,
        paymentSummary:
          paymentSummary[0] || {
            totalPayments: 0,
            totalAmount: 0,
            approvedPayments: 0,
            approvedAmount: 0,
            pendingPayments: 0,
            pendingAmount: 0,
            rejectedPayments: 0,
          },
        busOccupancy,
        routeStudentCount,
        attendanceSummary,
      },
    });
  }
);

// STUDENT PROFILE

app.patch(
  "/api/student/profile",
  authenticate,
  requireRole("student"),
  async (req, res) => {
    const { area, pickupPoint, routeId, scheduleId } =
      req.body || {};

    const updates = {};

    if (area !== undefined) {
      if (typeof area !== "string" || !area.trim()) {
        return res.status(400).json({
          error: "Choose a valid pickup area.",
        });
      }

      updates.area = area.trim();
    }

    if (pickupPoint !== undefined) {
      if (
        typeof pickupPoint !== "string" ||
        !pickupPoint.trim()
      ) {
        return res.status(400).json({
          error: "Choose a valid pickup point.",
        });
      }

      updates.pickupPoint = pickupPoint.trim();
    }

    if (routeId !== undefined) {
      if (
        typeof routeId !== "string" ||
        !await TransportRecord.exists({
          type: "routes",
          recordId: routeId,
        })
      ) {
        return res.status(400).json({
          error: "Choose a configured transport route.",
        });
      }

      updates.routeId = routeId;
    }

    if (scheduleId !== undefined) {
      if (
        typeof scheduleId !== "string" ||
        !await TransportRecord.exists({
          type: "schedules",
          recordId: scheduleId,
        })
      ) {
        return res.status(400).json({
          error: "Choose a configured transport schedule.",
        });
      }

      updates.scheduleId = scheduleId;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        error: "Provide at least one profile preference to update.",
      });
    }

    const account = await Account.findByIdAndUpdate(
      req.account.id,
      {
        $set: {
          ...(updates.area ? { area: updates.area } : {}),
          ...Object.fromEntries(
            Object.entries(updates).map(([key, value]) => [
              `profile.${key}`,
              value,
            ])
          ),
        },
      },
      { new: true, runValidators: true }
    );

    await TransportRecord.findOneAndUpdate(
      {
        type: "students",
        recordId: req.account.studentId,
      },
      {
        $set: {
          data: {
            ...req.account.profile,
            ...updates,
            id: req.account.studentId,
            name: req.account.name,
            email: req.account.email,
          },
        },
      }
    );

    return res.json({
      user: publicAccount(account),
    });
  }
);

// ADMIN ACCOUNTS

app.get(
  "/api/admin/accounts",
  authenticate,
  requireRole("admin"),
  async (req, res) => {
    const accounts = await Account.find().sort({
      createdAt: -1,
    });

    return res.json({
      accounts: accounts.map(publicAccount),
    });
  }
);

app.post(
  "/api/admin/accounts",
  authenticate,
  requireRole("admin"),
  async (req, res) => {
    const {
      role,
      email,
      password,
      name,
      studentId,
      driverId,
      area,
      profile = {},
    } = req.body || {};

    const normalizedEmail =
      typeof email === "string"
        ? email.trim().toLowerCase()
        : "";

    if (
      !["student", "driver", "admin"].includes(role) ||
      !emailPattern.test(normalizedEmail) ||
      typeof password !== "string" ||
      password.length < 8 ||
      typeof name !== "string" ||
      !name.trim() ||
      (role === "student" &&
        (typeof studentId !== "string" || !studentId.trim())) ||
      (role === "driver" &&
        (typeof driverId !== "string" || !driverId.trim())) ||
      !profile ||
      typeof profile !== "object" ||
      Array.isArray(profile)
    ) {
      return res.status(400).json({
        error:
          "Provide a valid role, IoBM email, name, and password of at least 8 characters.",
      });
    }

    if (await Account.exists({ email: normalizedEmail })) {
      return res.status(409).json({
        error: "An account with this email already exists.",
      });
    }

    if (
      role === "student" &&
      await Account.exists({
        studentId: studentId.trim(),
        role: "student",
      })
    ) {
      return res.status(409).json({
        error: "An account with this student ID already exists.",
      });
    }

    if (
      role === "driver" &&
      await Account.exists({
        driverId: driverId.trim(),
        role: "driver",
      })
    ) {
      return res.status(409).json({
        error: "An account with this driver ID already exists.",
      });
    }

    const account = await Account.create({
      role,
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 12),
      name: name.trim(),
      studentId:
        typeof studentId === "string" ? studentId.trim() : "",
      driverId:
        typeof driverId === "string" ? driverId.trim() : "",
      area: typeof area === "string" ? area.trim() : "",
      profile,
    });

    return res.status(201).json({
      account: publicAccount(account),
    });
  }
);

app.patch(
  "/api/admin/accounts/:id",
  authenticate,
  requireRole("admin"),
  async (req, res) => {
    if (typeof req.body?.active !== "boolean") {
      return res.status(400).json({
        error: "Set active to true or false.",
      });
    }

    if (
      req.account.id === req.params.id &&
      req.body.active === false
    ) {
      return res.status(400).json({
        error:
          "You cannot deactivate your own administrator account.",
      });
    }

    const account = await Account.findByIdAndUpdate(
      req.params.id,
      { $set: { active: req.body.active } },
      { new: true, runValidators: true }
    );

    if (!account) {
      return res.status(404).json({
        error: "Account not found.",
      });
    }

    return res.json({
      account: publicAccount(account),
    });
  }
);

app.delete(
  "/api/admin/accounts/:id",
  authenticate,
  requireRole("admin"),
  async (req, res) => {
    if (req.account.id === req.params.id) {
      return res.status(400).json({
        error:
          "You cannot delete your own administrator account.",
      });
    }

    const account = await Account.findByIdAndDelete(
      req.params.id
    );

    if (!account) {
      return res.status(404).json({
        error: "Account not found.",
      });
    }

    return res.status(204).end();
  }
);

// ADMIN STUDENT APPLICATIONS

app.get(
  "/api/admin/applications",
  authenticate,
  requireRole("admin"),
  async (req, res) => {
    const applications = await StudentApplication.find()
      .select("-passwordHash")
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ applications });
  }
);

app.patch(
  "/api/admin/applications/:id",
  authenticate,
  requireRole("admin"),
  async (req, res) => {
    const { status } = req.body || {};

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        error: "Application status must be approved or rejected.",
      });
    }

    const application = await StudentApplication.findById(
      req.params.id
    ).select("+passwordHash");

    if (!application) {
      return res.status(404).json({
        error: "Application not found.",
      });
    }

    if (application.status !== "pending") {
      return res.status(409).json({
        error: "This application has already been reviewed.",
      });
    }

    if (status === "approved") {
      const profile = application.profile;
      const studentId = profile.id || profile.studentId;

      if (
        await Account.exists({
          $or: [
            { email: application.email },
            { studentId },
          ],
        })
      ) {
        return res.status(409).json({
          error:
            "An account with this email or student ID already exists.",
        });
      }

      await Account.create({
        role: "student",
        email: application.email,
        passwordHash: application.passwordHash,
        name: profile.name,
        studentId,
        area: profile.area || "",
        profile,
      });
    }

    application.status = status;
    application.reviewedBy = req.account.id;
    application.reviewedAt = new Date();

    await application.save();

    return res.json({
      application: {
        id: application.id,
        email: application.email,
        status: application.status,
      },
    });
  }
);

// STUDENT PAYMENTS

app.post(
  "/api/student/payments",
  authenticate,
  requireRole("student"),
  async (req, res) => {
    const {
      payerName,
      reference,
      paymentDate,
      amount,
      method,
      receiptName,
      receiptDataUrl,
      semester,
    } = req.body || {};

    if (
      typeof payerName !== "string" ||
      !payerName.trim() ||
      typeof reference !== "string" ||
      !reference.trim() ||
      !Number.isFinite(Number(amount)) ||
      Number(amount) < 1 ||
      typeof method !== "string" ||
      !method.trim() ||
      typeof receiptName !== "string" ||
      !receiptName.trim() ||
      typeof receiptDataUrl !== "string" ||
      receiptDataUrl.length > 2800000 ||
      !/^data:(image\/[a-zA-Z0-9.+-]+|application\/pdf);base64,/.test(
        receiptDataUrl
      ) ||
      typeof paymentDate !== "string" ||
      !Number.isFinite(Date.parse(paymentDate)) ||
      typeof semester !== "string" ||
      !semester.trim()
    ) {
      return res.status(400).json({
        error:
          "Provide valid payment details and a receipt image or PDF under 2 MB.",
      });
    }

    const payments = await TransportRecord.find({
      type: "payments",
    }).lean();

    if (
      payments.some(
        ({ data }) =>
          data.reference?.toLowerCase() ===
          reference.trim().toLowerCase()
      )
    ) {
      return res.status(409).json({
        error:
          "This transaction reference has already been submitted.",
      });
    }

    if (
      payments.some(
        ({ data }) =>
          data.studentId === req.account.studentId &&
          data.semester === semester &&
          data.status === "Pending"
      )
    ) {
      return res.status(409).json({
        error:
          "A payment receipt for this semester is already awaiting review.",
      });
    }

    const recordId =
      `payment-${req.account.studentId}-${Date.now()}`;

    const record = await TransportRecord.create({
      type: "payments",
      recordId,
      data: {
        id: recordId,
        studentId: req.account.studentId,
        studentName: req.account.name,
        semester,
        payerName: payerName.trim(),
        reference: reference.trim(),
        paymentDate,
        amount: Number(amount),
        method: method.trim(),
        receiptName: receiptName.trim(),
        receiptDataUrl,
        status: "Pending",
        submittedAt: new Date().toISOString(),
        rejectionReason: "",
      },
    });

    return res.status(201).json({
      payment: {
        ...record.data,
        id: record.recordId,
      },
    });
  }
);

// ADMIN PAYMENT REVIEW

app.patch(
  "/api/admin/payments/:id",
  authenticate,
  requireRole("admin"),
  async (req, res) => {
    const {
      status,
      rejectionReason = "",
    } = req.body || {};

    if (
      !["Approved", "Rejected"].includes(status) ||
      (status === "Rejected" &&
        (typeof rejectionReason !== "string" ||
          !rejectionReason.trim()))
    ) {
      return res.status(400).json({
        error:
          "Choose Approved or Rejected and provide a reason when rejecting.",
      });
    }

    const record = await TransportRecord.findOne({
      type: "payments",
      recordId: req.params.id,
    });

    if (!record) {
      return res.status(404).json({
        error: "Payment receipt not found.",
      });
    }

    if (record.data.status !== "Pending") {
      return res.status(409).json({
        error: "This payment has already been reviewed.",
      });
    }

    record.data = {
      ...(record.data.toObject?.() || record.data),
      status,
      rejectionReason:
        status === "Rejected" ? rejectionReason.trim() : "",
      reviewedBy: req.account.id,
      reviewedAt: new Date().toISOString(),
    };

    await record.save();

    return res.json({
      payment: {
        ...(record.data.toObject?.() || record.data),
        id: record.recordId,
      },
    });
  }
);

// ADMIN TRANSPORT RECORDS

app.post(
  "/api/admin/transport/:type",
  authenticate,
  requireRole("admin"),
  async (req, res) => {
    const { type } = req.params;
    const { id, ...data } = req.body || {};

    if (
      !isValidRecordType(type) ||
      typeof id !== "string" ||
      !id.trim() ||
      !data ||
      Object.keys(data).length === 0
    ) {
      return res.status(400).json({
        error:
          "Provide a supported transport record type and a record with an ID.",
      });
    }

    try {
      const record = await TransportRecord.create({
        type,
        recordId: id.trim(),
        data: {
          ...data,
          id: id.trim(),
        },
      });

      return res.status(201).json({
        record: {
          ...(record.data.toObject?.() || record.data),
          id: record.recordId,
        },
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          error: "A record with this ID already exists.",
        });
      }

      throw error;
    }
  }
);

app.put(
  "/api/admin/transport/:type/:id",
  authenticate,
  requireRole("admin"),
  async (req, res) => {
    const { type, id } = req.params;
    const data = req.body;

    if (
      !isValidRecordType(type) ||
      !data ||
      typeof data !== "object" ||
      Array.isArray(data)
    ) {
      return res.status(400).json({
        error:
          "Provide a supported transport record type and valid record data.",
      });
    }

    const record = await TransportRecord.findOneAndUpdate(
      { type, recordId: id },
      {
        $set: {
          data: {
            ...data,
            id,
          },
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.json({
      record: {
        ...(record.data.toObject?.() || record.data),
        id: record.recordId,
      },
    });
  }
);

app.delete(
  "/api/admin/transport/:type/:id",
  authenticate,
  requireRole("admin"),
  async (req, res) => {
    if (!isValidRecordType(req.params.type)) {
      return res.status(400).json({
        error: "Unsupported transport record type.",
      });
    }

    const record = await TransportRecord.findOneAndDelete({
      type: req.params.type,
      recordId: req.params.id,
    });

    if (!record) {
      return res.status(404).json({
        error: "Transport record not found.",
      });
    }

    return res.status(204).end();
  }
);

// AREA CHAT

app.get(
  "/api/chat/:area",
  authenticate,
  async (req, res) => {
    if (!canAccessArea(req.account, req.params.area)) {
      return res.status(403).json({
        error:
          "You do not have access to this transport group.",
      });
    }

    const messages = await ChatMessage.find({
      area: req.params.area,
    })
      .sort({ createdAt: 1 })
      .limit(200)
      .lean();

    return res.json({
      messages: messages.map((message) => ({
        id: message._id.toString(),
        area: message.area,
        senderId: message.senderId.toString(),
        senderName: message.senderName,
        text: message.text,
        createdAt: message.createdAt,
      })),
    });
  }
);

app.post(
  "/api/chat/:area",
  authenticate,
  async (req, res) => {
    const { area } = req.params;

    const text =
      typeof req.body?.text === "string"
        ? req.body.text.trim()
        : "";

    if (!canAccessArea(req.account, area)) {
      return res.status(403).json({
        error:
          "You do not have access to this transport group.",
      });
    }

    if (!text || text.length > 500) {
      return res.status(400).json({
        error: "Messages must contain 1 to 500 characters.",
      });
    }

    const message = await ChatMessage.create({
      area,
      senderId: req.account.id,
      senderName: req.account.name,
      text,
    });

    return res.status(201).json({
      message: {
        id: message.id,
        area: message.area,
        senderId: req.account.id,
        senderName: message.senderName,
        text: message.text,
        createdAt: message.createdAt,
      },
    });
  }
);

app.patch(
  "/api/chat/:area/:messageId",
  authenticate,
  async (req, res) => {
    const text =
      typeof req.body?.text === "string"
        ? req.body.text.trim()
        : "";

    if (!text || text.length > 500) {
      return res.status(400).json({
        error: "Messages must contain 1 to 500 characters.",
      });
    }

    if (!canAccessArea(req.account, req.params.area)) {
      return res.status(403).json({
        error:
          "You do not have access to this transport group.",
      });
    }

    let messageId;

    try {
      messageId = new mongoose.Types.ObjectId(
        req.params.messageId
      );
    } catch (_) {
      return res.status(400).json({
        error: "Invalid chat message ID.",
      });
    }

    const message = await ChatMessage.findOne({
      _id: messageId,
      area: req.params.area,
    });

    if (!message) {
      return res.status(404).json({
        error: "Chat message not found.",
      });
    }

    if (
      req.account.role !== "admin" &&
      message.senderId.toString() !== req.account.id
    ) {
      return res.status(403).json({
        error: "You can only edit your own chat message.",
      });
    }

    message.text = text;
    await message.save();

    return res.json({
      message: {
        id: message.id,
        area: message.area,
        senderId: message.senderId.toString(),
        senderName: message.senderName,
        text: message.text,
        createdAt: message.createdAt,
      },
    });
  }
);

app.delete(
  "/api/chat/:area/:messageId",
  authenticate,
  async (req, res) => {
    if (!canAccessArea(req.account, req.params.area)) {
      return res.status(403).json({
        error:
          "You do not have access to this transport group.",
      });
    }

    let messageId;

    try {
      messageId = new mongoose.Types.ObjectId(
        req.params.messageId
      );
    } catch (_) {
      return res.status(400).json({
        error: "Invalid chat message ID.",
      });
    }

    const message = await ChatMessage.findOne({
      _id: messageId,
      area: req.params.area,
    });

    if (!message) {
      return res.status(404).json({
        error: "Chat message not found.",
      });
    }

    if (
      req.account.role !== "admin" &&
      message.senderId.toString() !== req.account.id
    ) {
      return res.status(403).json({
        error: "You can only delete your own chat message.",
      });
    }

    await ChatMessage.deleteOne({ _id: messageId });

    return res.status(204).end();
  }
);

// GLOBAL ERROR HANDLER

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      error: "The submitted data is invalid.",
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      error: "A record with those details already exists.",
    });
  }

  console.error("UniRide API error:", error);

  return res.status(500).json({
    error: "An unexpected server error occurred.",
  });
});

// SERVER STARTUP

async function startServer() {
  const mongoUri =
    process.env.MONGODB_URI || process.env.MONGO_URI;

  if (!mongoUri || !process.env.JWT_SECRET) {
    throw new Error(
      "MONGO_URI (or MONGODB_URI) and JWT_SECRET must be configured before starting UniRide."
    );
  }

  const port = Number(process.env.PORT) || 5000;

  // Start listening first so Render can detect the open port.
  await new Promise((resolve, reject) => {
    server.once("error", reject);

    server.listen(port, () => {
      server.removeListener("error", reject);
      resolve();
    });
  });

  console.log(`UniRide API listening on port ${port}`);

  try {
    // Connect to MongoDB.
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 15000,
    });

    console.log("MongoDB connected successfully.");

    // Create database indexes.
    await Promise.all(
      [
        Account,
        Attendance,
        ChatMessage,
        Notification,
        Reservation,
        StudentApplication,
        TransportRecord,
      ].map((model) => model.createIndexes())
    );

    console.log("Database indexes are ready.");

    // Create initial administrator if needed.
    const bootstrapEmail =
      process.env.BOOTSTRAP_ADMIN_EMAIL
        ?.trim()
        .toLowerCase();

    const bootstrapPassword =
      process.env.BOOTSTRAP_ADMIN_PASSWORD;

    const bootstrapName =
      process.env.BOOTSTRAP_ADMIN_NAME?.trim();

    if (
      bootstrapEmail &&
      bootstrapPassword &&
      bootstrapName
    ) {
      if (
        !emailPattern.test(bootstrapEmail) ||
        bootstrapPassword.length < 12
      ) {
        throw new Error(
          "Bootstrap admin must use an IoBM email and a password of at least 12 characters."
        );
      }

      if (!await Account.exists({ role: "admin" })) {
        await Account.create({
          role: "admin",
          email: bootstrapEmail,
          passwordHash: await bcrypt.hash(
            bootstrapPassword,
            12
          ),
          name: bootstrapName,
        });

        console.log(
          "Created the initial administrator account."
        );
      }
    }

    // Prepare demo data.
    if (process.env.DEMO_MODE === "true") {
      await seedDemoData();
      console.log("UniRide demo dataset is ready.");
    }

    if (!await Account.exists({ role: "admin" })) {
      console.warn(
        "No administrator exists. Configure BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_PASSWORD, and BOOTSTRAP_ADMIN_NAME for first-time setup."
      );
    }

    console.log("UniRide startup completed successfully.");
  } catch (error) {
    console.error(
      "UniRide startup failed:",
      error.message
    );

    await mongoose.disconnect().catch(() => {});

    await new Promise((resolve) => {
      server.close(resolve);
    });

    throw error;
  }
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error(
      "Could not start UniRide API:",
      error.message
    );

    process.exit(1);
  });
}

module.exports = {
  app,
  server,
  startServer,
};
