import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from "react";
import { pickupPointsByArea } from "../data/transportOptions.js";
import { apiRequest } from "../lib/api.js";
import { useAuth } from "./AuthContext.jsx";

const SimulatorContext = createContext(null);

function createInitialState() {
  const state = {
    version: 2,
    currentStudentId: "",
    selectedBusId: "",
    selectedScheduleId: "",
    students: [],
    drivers: [],
    buses: [],
    routes: [],
    schedules: [],
    payments: [],
    attendance: {},
    notifications: [],
    unauthorizedAttempts: [],
    journeys: [],
  };
  return normalizeSeatPlans(state);
}

function normalizeSeatPlans(state) {
  const studentsById = new Map(state.students.map((student) => [student.id, student]));
  const claimed = new Set();
  const buses = state.buses.map((bus) => {
    const seatPlans = { ...(bus.seatPlans || {}) };
    Object.keys(seatPlans).forEach((scheduleId) => {
      const plan = seatPlans[scheduleId] || { occupied: {}, reserved: {}, pending: {} };
      const occupied = {};
      const reserved = {};
      const pending = {};
      [plan.occupied, plan.reserved, plan.pending].forEach((section, sectionIndex) => {
        Object.entries(section || {}).forEach(([seat, owner]) => {
          const student = studentsById.get(owner.studentId);
          const claimKey = `${scheduleId}:${owner.studentId}`;
          if (!student || student.busId !== bus.id || claimed.has(claimKey)) return;
          claimed.add(claimKey);
          [occupied, reserved, pending][sectionIndex][seat] = owner;
        });
      });
      seatPlans[scheduleId] = { occupied, reserved, pending };
    });
    const gpsState = bus.gps || { progress: 0, running: false, status: "Not started", speed: 0, stopIndex: 0 };
    const paused = !gpsState.running && gpsState.progress > 0 && gpsState.progress < 1;
    const gps = paused
      ? { ...gpsState, status: "Paused", speed: 0 }
      : gpsState;
    return { ...bus, status: paused ? "Paused" : bus.status || gps.status, seatPlans, gps };
  });
  return { ...state, buses };
}

function loadInitialState() {
  return createInitialState();
}

function makeNotification(state, notification) {
  const entry = {
    id: `NTF-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: notification.title,
    body: notification.body,
    category: notification.category || "System",
    createdAt: new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" }).format(new Date()),
    read: false,
    roles: notification.roles || ["student", "driver", "admin"],
    studentId: notification.studentId,
  };
  return [entry, ...state.notifications].slice(0, 100);
}

function reducer(state, action) {
  switch (action.type) {
    case "HYDRATE_TRANSPORT": {
      const attendance = Object.fromEntries((action.transport.attendance || []).map((entry) => [entry.studentId, entry.status]));
      return normalizeSeatPlans({
        ...state,
        ...action.transport,
        attendance,
        selectedBusId: state.selectedBusId && action.transport.buses.some((bus) => bus.id === state.selectedBusId)
          ? state.selectedBusId
          : action.transport.buses[0]?.id || "",
        selectedScheduleId: state.selectedScheduleId && action.transport.schedules.some((schedule) => schedule.id === state.selectedScheduleId)
          ? state.selectedScheduleId
          : action.transport.schedules[0]?.id || "",
      });
    }
    case "SET_SCHEDULE":
      return { ...state, selectedScheduleId: action.scheduleId };
    case "SET_SELECTED_BUS":
      return { ...state, selectedBusId: action.busId };
    case "SET_CURRENT_STUDENT":
      return { ...state, currentStudentId: action.studentId };
    case "ADD_NOTIFICATION":
      return { ...state, notifications: makeNotification(state, action.notification) };
    case "MARK_NOTIFICATION": {
      const notifications = state.notifications.map((entry) =>
        entry.id === action.id ? { ...entry, read: true } : entry,
      );
      return { ...state, notifications };
    }
    case "MARK_UNREAD_NOTIFICATION": {
      const notifications = state.notifications.map((entry) =>
        entry.id === action.id ? { ...entry, read: false } : entry,
      );
      return { ...state, notifications };
    }
    case "MARK_ALL_NOTIFICATIONS": {
      const notifications = state.notifications.map((entry) =>
        entry.roles.includes(action.role)
        && (action.role !== "student" || !entry.studentId || entry.studentId === action.studentId)
          ? { ...entry, read: true }
          : entry,
      );
      return { ...state, notifications };
    }
    case "REQUEST_RESERVATION": {
      const buses = state.buses.map((bus) => {
        const plan = { ...(bus.seatPlans[action.scheduleId] || { occupied: {}, reserved: {}, pending: {} }) };
        const reserved = { ...plan.reserved };
        const pending = { ...plan.pending };
        Object.keys(reserved).forEach((seat) => {
          if (reserved[seat].studentId === action.student.id) delete reserved[seat];
        });
        Object.keys(pending).forEach((seat) => {
          if (pending[seat].studentId === action.student.id) delete pending[seat];
        });
        if (bus.id === action.busId) pending[action.seatNumber] = { studentId: action.student.id, name: action.student.name };
        return {
          ...bus,
          seatPlans: {
            ...bus.seatPlans,
            [action.scheduleId]: { ...plan, reserved, pending },
          },
        };
      });
      return {
        ...state,
        buses,
        notifications: makeNotification(state, {
          title: "Seat reservation requested",
          body: `${action.student.name} requested seat ${action.seatNumber} on ${action.busCode}.`,
          category: "Seat",
          roles: ["student", "admin"],
        }),
      };
    }
    case "REVIEW_RESERVATION": {
      const buses = state.buses.map((bus) => {
        if (bus.id !== action.busId) return bus;
        const plan = { ...bus.seatPlans[action.scheduleId] };
        const pending = { ...plan.pending };
        const reserved = { ...plan.reserved };
        const request = pending[action.seatNumber];
        if (!request) return bus;
        delete pending[action.seatNumber];
        if (action.approve) reserved[action.seatNumber] = request;
        return { ...bus, seatPlans: { ...bus.seatPlans, [action.scheduleId]: { ...plan, pending, reserved } } };
      });
      return {
        ...state,
        buses,
        notifications: makeNotification(state, {
          title: action.approve ? "Seat reservation confirmed" : "Seat reservation declined",
          body: `Seat ${action.seatNumber} on ${action.busCode} was ${action.approve ? "approved" : "declined"}.`,
          category: "Seat",
          roles: ["student", "admin"],
        }),
      };
    }
    case "OCCUPY_SEAT": {
      const buses = state.buses.map((bus) => {
        const plan = { ...(bus.seatPlans[action.scheduleId] || { occupied: {}, reserved: {}, pending: {} }) };
        const occupied = { ...plan.occupied };
        const reserved = { ...plan.reserved };
        const pending = { ...plan.pending };
        Object.keys(reserved).forEach((seat) => {
          if (reserved[seat].studentId === action.student.id) delete reserved[seat];
        });
        Object.keys(pending).forEach((seat) => {
          if (pending[seat].studentId === action.student.id) delete pending[seat];
        });
        if (bus.id === action.busId) {
          delete reserved[action.seatNumber];
          delete pending[action.seatNumber];
          occupied[action.seatNumber] = { studentId: action.student.id, name: action.student.name };
        }
        return {
          ...bus,
          seatPlans: {
            ...bus.seatPlans,
            [action.scheduleId]: { ...plan, occupied, reserved, pending },
          },
        };
      });
      return {
        ...state,
        buses,
        notifications: makeNotification(state, {
          title: "Seat occupancy updated",
          body: `${action.student.name} occupied seat ${action.seatNumber} on ${action.busCode}.`,
          category: "Seat",
          roles: ["student", "driver", "admin"],
        }),
      };
    }
    case "VACATE_SEAT": {
      const buses = state.buses.map((bus) => {
        if (bus.id !== action.busId) return bus;
        const plan = { ...bus.seatPlans[action.scheduleId] };
        const occupied = { ...plan.occupied };
        delete occupied[action.seatNumber];
        return { ...bus, seatPlans: { ...bus.seatPlans, [action.scheduleId]: { ...plan, occupied } } };
      });
      return {
        ...state,
        buses,
        notifications: makeNotification(state, {
          title: "Seat became available",
          body: `Seat ${action.seatNumber} on ${action.busCode} is available again.`,
          category: "Seat",
          roles: ["student", "driver", "admin"],
        }),
      };
    }
    case "UNAUTHORIZED_ATTEMPT": {
      const attempt = {
        id: `ALT-${Date.now()}`,
        busId: action.bus.id,
        busCode: action.bus.code,
        seatNumber: action.seatNumber || null,
        attemptedBy: "Unregistered passenger",
        time: new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" }).format(new Date()),
        status: "Rejected",
      };
      return {
        ...state,
        unauthorizedAttempts: [attempt, ...state.unauthorizedAttempts],
        notifications: makeNotification(state, {
          title: "Unauthorized boarding attempt rejected",
          body: `An unregistered passenger was blocked from ${action.bus.code}. No seat was assigned.`,
          category: "Security",
          roles: ["driver", "admin"],
        }),
      };
    }
    case "START_GPS":
    case "RESUME_GPS": {
      const buses = state.buses.map((bus) => {
        if (bus.id !== action.busId) return bus;
        const progress = bus.gps.progress >= 1 ? 0 : bus.gps.progress;
        return { ...bus, status: "On Route", gps: { ...bus.gps, progress, running: true, status: "On Route", speed: 32 } };
      });
      const nextState = { ...state, buses };
      if (action.type === "START_GPS") {
        nextState.notifications = makeNotification(nextState, {
          title: "Journey started",
          body: `${action.busCode} demo journey has started.`,
          category: "Journey",
          roles: ["student", "driver", "admin"],
        });
      }
      return nextState;
    }
    case "PAUSE_GPS": {
      const buses = state.buses.map((bus) =>
        bus.id === action.busId
          ? { ...bus, status: "Paused", gps: { ...bus.gps, running: false, status: "Paused", speed: 0 } }
          : bus,
      );
      return { ...state, buses };
    }
    case "END_GPS": {
      const buses = state.buses.map((bus) =>
        bus.id === action.busId
          ? { ...bus, status: "Journey Completed", gps: { ...bus.gps, progress: 1, running: false, status: "Journey Completed", speed: 0 } }
          : bus,
      );
      return {
        ...state,
        buses,
        notifications: makeNotification(state, {
          title: "Journey completed",
          body: `${action.busCode} demo journey was completed.`,
          category: "Journey",
          roles: ["student", "driver", "admin"],
        }),
      };
    }
    case "RESET_GPS": {
      const buses = state.buses.map((bus) =>
        bus.id === action.busId
          ? { ...bus, status: "Stopped", gps: { ...bus.gps, progress: 0, running: false, status: "Stopped", speed: 0, stopIndex: 0 } }
          : bus,
      );
      return { ...state, buses };
    }
    case "MARK_STOP": {
      const buses = state.buses.map((bus) => {
        if (bus.id !== action.busId) return bus;
        const stopIndex = action.arrived ? bus.gps.stopIndex : Math.min(bus.gps.stopIndex + 1, action.stopCount - 1);
        const status = action.arrived ? "Stopped" : "On Route";
        return { ...bus, status, gps: { ...bus.gps, stopIndex, status, speed: action.arrived ? 0 : 20 } };
      });
      return {
        ...state,
        buses,
        notifications: makeNotification(state, {
          title: action.arrived ? "Bus arrived at pickup point" : "Bus departed stop",
          body: `${action.busCode} ${action.arrived ? "arrived at" : "departed"} ${action.stopName}.`,
          category: "Bus",
          roles: ["student", "driver", "admin"],
        }),
      };
    }
    case "SET_ATTENDANCE":
      return { ...state, attendance: { ...state.attendance, [action.studentId]: action.status } };
    case "ASSIGN_DRIVER": {
      const buses = state.buses.map((bus) => bus.id === action.busId ? { ...bus, driverId: action.driverId } : bus);
      const driver = state.drivers.find((entry) => entry.id === action.driverId);
      const bus = state.buses.find((entry) => entry.id === action.busId);
      const nextState = { ...state, buses };
      nextState.notifications = makeNotification(nextState, {
        title: "Driver assignment changed",
        body: `${driver?.name || "A driver"} was assigned to ${bus?.code || "a vehicle"}.`,
        category: "Fleet",
        roles: ["driver", "admin"],
      });
      return nextState;
    }
    case "ADD_TOAST":
      return { ...state, toasts: [...(state.toasts || []), action.toast] };
    case "REMOVE_TOAST":
      return { ...state, toasts: (state.toasts || []).filter((toast) => toast.id !== action.id) };
    default:
      return state;
  }
}

export function SimulatorProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitialState);
  const [toastQueue, setToastQueue] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState("");
  const [loadedUserId, setLoadedUserId] = useState(null);
  const { user } = useAuth();
  const userId = user?.id;

  const refreshTransport = useCallback(async () => {
    if (!userId) {
      dispatch({ type: "HYDRATE_TRANSPORT", transport: {
        students: [], drivers: [], buses: [], routes: [], schedules: [], payments: [],
        attendance: [],  notifications: [], unauthorizedAttempts: [], journeys: [],
      } });
      setDataError("");
      setLoadedUserId(null);
      return;
    }

    setDataLoading(true);
    setDataError("");
    try {
      const { transport } = await apiRequest("/transport");
      dispatch({ type: "HYDRATE_TRANSPORT", transport });
      setLoadedUserId(userId);
    } catch (error) {
      setDataError(error.message);
    } finally {
      setDataLoading(false);
    }
  }, [userId]);

  useEffect(() => { refreshTransport(); }, [refreshTransport]);

  const showToast = useCallback((message, tone = "info") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToastQueue((queue) => [...queue, { id, message, tone }]);
    window.setTimeout(() => setToastQueue((queue) => queue.filter((toast) => toast.id !== id)), 3600);
  }, []);

  const accountProfile = user?.profile || {};
  const currentStudent = state.students.find((student) => student.id === (user?.studentId || state.currentStudentId))
    || (user?.role === "student"
      ? { ...accountProfile, id: user.studentId || accountProfile.id || "", name: user.name, email: user.email, area: user.area || accountProfile.area || "" }
      : state.students[0] || null);
  const dataReady = Boolean(user && loadedUserId === user.id);
  const actions = useMemo(() => ({
    setSchedule(scheduleId) {
      if (!state.schedules.some((schedule) => schedule.id === scheduleId)) return;
      dispatch({ type: "SET_SCHEDULE", scheduleId });
    },
    setSelectedBus(busId) {
      if (state.buses.some((bus) => bus.id === busId)) dispatch({ type: "SET_SELECTED_BUS", busId });
    },
    async updateStudent(updates) {
      const pickupPoints = pickupPointsByArea[updates.area || currentStudent.area] || [];
      if (updates.pickupPoint && !pickupPoints.includes(updates.pickupPoint)) {
        return showToast("Choose a pickup point in the selected area.", "error");
      }
      if (updates.scheduleId && !state.schedules.some((schedule) => schedule.id === updates.scheduleId)) {
        return showToast("Choose a valid transport schedule.", "error");
      }
      if (updates.routeId && !state.routes.some((route) => route.id === updates.routeId)) {
        return showToast("Choose a valid transport route.", "error");
      }
      try {
        await apiRequest("/student/profile", { method: "PATCH", body: JSON.stringify(updates) });
        await refreshTransport();
        if (updates.area) showToast("Your pickup area has been updated.");
        else showToast("Your transport preferences have been saved.");
      } catch (error) {
        showToast(error.message, "error");
      }
    },
    activateStudent(studentId) {
      if (!state.students.some((entry) => entry.id === studentId)) return false;
      dispatch({ type: "SET_CURRENT_STUDENT", studentId });
      return true;
    },
    async requestReservation(busId, scheduleId, seatNumber) {
      const bus = state.buses.find((entry) => entry.id === busId);
      const plan = bus?.seatPlans[scheduleId];
      const seat = String(seatNumber);
      if (!bus || !plan) return showToast("Select a valid bus and schedule.", "error");
      if (busId !== currentStudent.busId) return showToast("You can only reserve a seat on your assigned bus.", "error");
      if (!Number.isInteger(Number(seat)) || Number(seat) < 1 || Number(seat) > bus.capacity) return showToast("Select a valid seat on this bus.", "error");
      const sameSchedulePlans = state.buses.map((entry) => entry.seatPlans[scheduleId]).filter(Boolean);
      if (sameSchedulePlans.some((entry) => Object.values(entry.occupied).some((owner) => owner.studentId === currentStudent.id))) {
        return showToast("Vacate your occupied seat before requesting a reservation.", "error");
      }
      if (state.buses.some((entry) => entry.id !== busId && Object.values(entry.seatPlans[scheduleId]?.reserved || {}).concat(Object.values(entry.seatPlans[scheduleId]?.pending || {})).some((owner) => owner.studentId === currentStudent.id))) {
        return showToast("You already have a seat request on another bus for this schedule.", "error");
      }
      if (plan.reserved[seat]?.studentId === currentStudent.id) return showToast(`Seat ${seat} is already reserved for you.`);
      if (plan.pending[seat]?.studentId === currentStudent.id) return showToast(`Seat ${seat} is already awaiting approval.`);
      if (plan.occupied[seat] || (plan.reserved[seat] && plan.reserved[seat].studentId !== currentStudent.id) || (plan.pending[seat] && plan.pending[seat].studentId !== currentStudent.id)) {
        return showToast("That seat is no longer available.", "error");
      }
      try {
        await apiRequest("/student/reservations", { method: "POST", body: JSON.stringify({ busId, scheduleId, seatNumber: seat, action: "request" }) });
        await refreshTransport();
        showToast(`Seat ${seat} request sent for admin approval.`);
      } catch (error) {
        showToast(error.message, "error");
      }
    },
    async reviewReservation(busId, scheduleId, seatNumber, approve) {
      const bus = state.buses.find((entry) => entry.id === busId);
      if (!bus) return showToast("Bus not found.", "error");
      const request = bus.seatPlans[scheduleId]?.pending[String(seatNumber)];
      if (!request) return showToast("This reservation request is no longer pending.", "error");
      if (approve) {
        const hasConflictingClaim = state.buses.some((entry) =>
          ["occupied", "reserved", "pending"].some((section) =>
            Object.entries(entry.seatPlans[scheduleId]?.[section] || {}).some(([seat, owner]) =>
              owner.studentId === request.studentId
              && !(entry.id === busId && seat === String(seatNumber) && section === "pending"),
            ),
          ),
        );
        if (hasConflictingClaim || bus.seatPlans[scheduleId]?.occupied[String(seatNumber)] || bus.seatPlans[scheduleId]?.reserved[String(seatNumber)]) {
          return showToast("This request conflicts with an occupied or reserved seat.", "error");
        }
      }
      try {
        await apiRequest(`/admin/reservations/${encodeURIComponent(`${busId}:${scheduleId}:${seatNumber}`)}`, { method: "PATCH", body: JSON.stringify({ approve }) });
        await refreshTransport();
        showToast(approve ? "Reservation approved." : "Reservation declined.", approve ? "success" : "info");
      } catch (error) {
        showToast(error.message, "error");
      }
    },
    async occupySeat(busId, scheduleId, seatNumber) {
      const bus = state.buses.find((entry) => entry.id === busId);
      const plan = bus?.seatPlans[scheduleId];
      const seat = String(seatNumber);
      if (!bus || !plan) return showToast("Select a valid bus and schedule.", "error");
      if (busId !== currentStudent.busId) return showToast("You can only occupy a seat on your assigned bus.", "error");
      if (!Number.isInteger(Number(seat)) || Number(seat) < 1 || Number(seat) > bus.capacity) return showToast("Select a valid seat on this bus.", "error");
      const alreadyOccupied = state.buses.some((entry) => Object.values(entry.seatPlans[scheduleId]?.occupied || {}).some((owner) => owner.studentId === currentStudent.id));
      if (alreadyOccupied) return showToast("You already occupy a seat on this journey. Vacate it before changing seats.", "error");
      if (plan.occupied[seat] || (plan.reserved[seat] && plan.reserved[seat].studentId !== currentStudent.id) || (plan.pending[seat] && plan.pending[seat].studentId !== currentStudent.id)) {
        return showToast("That seat is assigned to another passenger.", "error");
      }
      if (Object.keys(plan.occupied).length >= bus.capacity) return showToast("This bus is at capacity. Occupancy was rejected.", "error");
      try {
        await apiRequest("/student/reservations", { method: "POST", body: JSON.stringify({ busId, scheduleId, seatNumber: seat, action: "occupy" }) });
        await refreshTransport();
        showToast(`Seat ${seat} occupied. Safe journey, ${currentStudent.name.split(" ")[0]}!`, "success");
      } catch (error) {
        showToast(error.message, "error");
      }
    },
    async vacateSeat(busId, scheduleId, seatNumber) {
      const bus = state.buses.find((entry) => entry.id === busId);
      const owner = bus?.seatPlans[scheduleId]?.occupied[String(seatNumber)];
      if (owner?.studentId !== currentStudent.id) return showToast("You can only vacate your own seat.", "error");
      try {
        await apiRequest("/student/reservations", { method: "POST", body: JSON.stringify({ busId, scheduleId, seatNumber, action: "vacate" }) });
        await refreshTransport();
        showToast(`Seat ${seatNumber} is now available.`);
      } catch (error) {
        showToast(error.message, "error");
      }
    },
    async unauthorizedAttempt(busId, seatNumber) {
      const bus = state.buses.find((entry) => entry.id === busId);
      if (!bus) return showToast("Select a valid bus.", "error");
      try {
        await apiRequest("/student/unauthorized-attempt", { method: "POST", body: JSON.stringify({ busId, seatNumber }) });
        await refreshTransport();
        showToast("Unauthorized boarding blocked — no seat was assigned.", "error");
      } catch (error) {
        showToast(error.message, "error");
      }
    },
    async startJourney(busId) {
      const bus = state.buses.find((entry) => entry.id === busId);
      if (!bus) return showToast("Select a valid bus.", "error");
      try { await apiRequest(`/driver/trips/${encodeURIComponent(busId)}/start`, { method: "PATCH" }); await refreshTransport(); showToast(`${bus.code} demo journey started.`, "success"); }
      catch (error) { showToast(error.message, "error"); }
    },
    async pauseJourney(busId) {
      try { await apiRequest(`/driver/trips/${encodeURIComponent(busId)}/pause`, { method: "PATCH" }); await refreshTransport(); showToast("Demo journey paused."); }
      catch (error) { showToast(error.message, "error"); }
    },
    async resumeJourney(busId) {
      try { await apiRequest(`/driver/trips/${encodeURIComponent(busId)}/resume`, { method: "PATCH" }); await refreshTransport(); showToast("Demo journey resumed.", "success"); }
      catch (error) { showToast(error.message, "error"); }
    },
    async resetJourney(busId) {
      try { await apiRequest(`/driver/trips/${encodeURIComponent(busId)}/reset`, { method: "PATCH" }); await refreshTransport(); showToast("Demo journey reset to its starting point."); }
      catch (error) { showToast(error.message, "error"); }
    },
    async endJourney(busId) {
      const bus = state.buses.find((entry) => entry.id === busId);
      if (!bus) return showToast("Select a valid bus.", "error");
      try { await apiRequest(`/driver/trips/${encodeURIComponent(busId)}/end`, { method: "PATCH" }); await refreshTransport(); showToast(`${bus.code} journey completed.`, "success"); }
      catch (error) { showToast(error.message, "error"); }
    },
    async markStop(busId, arrived, stopName, stopCount) {
      const bus = state.buses.find((entry) => entry.id === busId);
      if (!bus) return showToast("Select a valid bus.", "error");
      try { await apiRequest(`/driver/trips/${encodeURIComponent(busId)}/${arrived ? "arrive" : "depart"}`, { method: "PATCH" }); await refreshTransport(); showToast(arrived ? `Arrived at ${stopName}.` : `Departed ${stopName}.`, "success"); }
      catch (error) { showToast(error.message, "error"); }
    },
    async setAttendance(studentId, status) {
      try {
        await apiRequest("/driver/attendance", { method: "PUT", body: JSON.stringify({ studentId, scheduleId: state.selectedScheduleId, status }) });
        await refreshTransport();
        showToast(`Attendance saved for ${studentId}.`, "success");
      } catch (error) { showToast(error.message, "error"); }
    },
    assignDriver(busId, driverId) {
      dispatch({ type: "ASSIGN_DRIVER", busId, driverId });
      showToast("Driver assignment updated.", "success");
    },
    async addNotification(notification) {
      try { await apiRequest("/notifications", { method: "POST", body: JSON.stringify(notification) }); await refreshTransport(); }
      catch (error) { showToast(error.message, "error"); }
    },
    async markNotification(id) {
      try { await apiRequest(`/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH", body: JSON.stringify({ read: true }) }); await refreshTransport(); }
      catch (error) { showToast(error.message, "error"); }
    },
    async markUnreadNotification(id) {
      try { await apiRequest(`/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH", body: JSON.stringify({ read: false }) }); await refreshTransport(); }
      catch (error) { showToast(error.message, "error"); }
    },
    async markAllNotifications(role, studentId) {
      try { await apiRequest("/notifications/read-all", { method: "PATCH", body: "{}" }); await refreshTransport(); }
      catch (error) { showToast(error.message, "error"); }
    },
  }), [currentStudent, refreshTransport, showToast, state.buses, state.drivers, state.routes, state.schedules, state.students, state.payments]);

  return (
    <SimulatorContext.Provider value={{ state, currentStudent, actions, toastQueue, dataLoading, dataError, dataReady, refreshTransport }}>
      {children}
    </SimulatorContext.Provider>
  );
}

export function useSimulator() {
  const context = useContext(SimulatorContext);
  if (!context) throw new Error("useSimulator must be used within SimulatorProvider.");
  return context;
}
