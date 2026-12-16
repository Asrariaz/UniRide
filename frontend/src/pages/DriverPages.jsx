import { useMemo, useState } from "react";
import {
  ArrowRight,
  BusFront,
  Check,
  Clock3,
  MapPin,
  Navigation,
  Play,
  RotateCcw,
  ShieldAlert,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useSimulator } from "../context/SimulatorContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { Avatar, MetricCard, PageHeading, Panel, StatusPill } from "../components/TransportComponents.jsx";
import RouteMap from "../components/RouteMap.jsx";
import SeatOccupancy from "../components/SeatOccupancy.jsx";

export function DriverHome() {
  const { state, actions } = useSimulator();
  const { user } = useAuth();
  const bus = state.buses.find((entry) => entry.driverId === user?.driverId) || null;
  const driver = state.drivers.find((entry) => entry.id === user?.driverId);
  const [selectedSeat, setSelectedSeat] = useState(1);
  const route = state.routes.find((entry) => entry.id === bus?.routeId);
  const schedule = state.schedules.find((entry) => entry.id === state.selectedScheduleId);
  const passengers = useMemo(() => state.students.filter((student) => student.busId === bus?.id && student.scheduleId === state.selectedScheduleId), [state.students, bus?.id, state.selectedScheduleId]);
  const unauthorized = state.unauthorizedAttempts.filter((attempt) => attempt.busId === bus?.id);
  const plan = bus?.seatPlans?.[state.selectedScheduleId] || { occupied: {}, reserved: {}, pending: {} };
  const nextStop = route?.stops[Math.min(bus?.gps?.stopIndex || 0, (route?.stops.length || 1) - 1)] || "IoBM Korangi Creek";

  if (!bus) return <div className="sim-page-stack"><PageHeading eyebrow="DRIVER CONSOLE · KARACHI" title={<>Your shift, <span className="sim-heading-accent">ready.</span></>} subtitle={`Welcome, ${user?.name || "driver"}. Your assigned vehicle and route will appear here when the transport office has configured them.`} /><Panel title="No vehicle assigned"><div className="sim-inline-empty">Contact the transport administrator to confirm your vehicle and route assignment.</div></Panel></div>;

  function toggleStop() {
    const arrived = bus.status !== "Stopped";
    actions.markStop(bus.id, arrived, nextStop, route?.stops.length || 1);
  }

  return (
    <div className="sim-page-stack">
      <PageHeading eyebrow="DRIVER CONSOLE · ASSIGNED ROUTE" title={<>Your route, <span className="sim-heading-accent">{driver?.name?.split(" ")[0] || "ready"}.</span></>} subtitle="Your assigned vehicle, passengers, and route operations." action={<StatusPill tone={bus.gps.running ? "green" : bus.gps.status === "Stopped" ? "orange" : "blue"}>Demo · {bus.gps.status}</StatusPill>} />
      <div className="sim-driver-shift-banner">
        <Avatar name={driver?.name || "Driver"} photo={driver?.photo} size="xlarge" />
        <div className="sim-driver-shift-copy"><span className="sim-overline">ON-DUTY DRIVER · {driver?.id}</span><h2>{driver?.name || "No driver assigned"}</h2><p>{driver?.phone} · License {driver?.license}</p></div>
        <div className="sim-shift-vehicle"><span><BusFront size={17} />{bus.code}</span><strong>{bus.registration}</strong><small>{bus.capacity} passenger seats</small></div>
        <div className="sim-shift-route"><span><MapPin size={16} />{route?.name}</span><strong>{schedule?.label}</strong><small>{schedule?.time}</small></div>
        <StatusPill tone="green">{driver?.status || "Assigned"}</StatusPill>
      </div>
      <div className="sim-metric-grid">
        <MetricCard label="Registered riders" value={passengers.length} note={`for ${schedule?.short || "selected schedule"}`} icon={Users} tone="blue" />
        <MetricCard label="Physical check-ins" value={Object.keys(plan.occupied).length} note={`${Object.keys(plan.reserved).length} reserved seats`} icon={Check} tone="green" />
        <MetricCard label="Seats remaining" value={Math.max(0, bus.capacity - Object.keys(plan.occupied).length - Object.keys(plan.reserved).length - Object.keys(plan.pending).length)} note={`of ${bus.capacity} total`} icon={BusFront} tone="violet" />
        <MetricCard label="Unauthorized attempts" value={unauthorized.length} note="Rejected · no seat assigned" icon={ShieldAlert} tone={unauthorized.length ? "orange" : "green"} />
      </div>

      <div className="sim-driver-control-bar">
        <div><span className="sim-overline">DEMO JOURNEY CONTROLS</span><strong>{bus.gps.status === "Journey Completed" ? "Route complete" : bus.gps.running ? "Journey in progress" : bus.gps.progress > 0 || bus.gps.status === "Paused" ? "Journey paused" : "Ready for departure"}</strong><small>These controls update trip status only; the bus stays at its sample location.</small></div>
        <div className="sim-button-row">
          {!bus.gps.running && bus.gps.progress === 0 && bus.gps.status === "Stopped" && <button className="sim-button sim-button-primary" onClick={() => actions.startJourney(bus.id)}><Play size={15} />Start journey</button>}
          {bus.gps.running && <button className="sim-button sim-button-outline" onClick={() => actions.pauseJourney(bus.id)}><span className="sim-pause-icon">Ⅱ</span>Pause journey</button>}
          {!bus.gps.running && (bus.gps.progress > 0 || bus.gps.status === "Paused") && bus.gps.progress < 1 && <button className="sim-button sim-button-primary" onClick={() => actions.resumeJourney(bus.id)}><Play size={15} />Resume journey</button>}
          {bus.gps.progress < 1 && <button className="sim-button sim-button-danger" onClick={() => actions.endJourney(bus.id)}>End journey</button>}
          <button className="sim-button sim-button-quiet" onClick={() => actions.resetJourney(bus.id)}><RotateCcw size={14} />Reset journey</button>
        </div>
      </div>

      <div className="sim-dashboard-grid sim-grid-driver">
        <Panel title="Sample route & vehicle position" subtitle={`${route?.name || "Campus route"} · Karachi · Fixed demo location`} action={<Link className="sim-inline-link" to="/driver/live-journey"><Navigation size={14} />View demo map</Link>}>
          <RouteMap busId={bus.id} height={390} showControls />
          <div className="sim-driver-stop-control"><div className="sim-driver-stop-copy"><span className="sim-overline">NEXT SCHEDULED STOP</span><strong>{nextStop}</strong><small>Mark arrival or departure to notify passengers.</small></div><button className={`sim-button ${bus.status === "Stopped" ? "sim-button-outline" : "sim-button-primary"}`} onClick={toggleStop}><MapPin size={15} />{bus.status === "Stopped" ? "Depart stop" : "Arrived at stop"}</button></div>
        </Panel>
        <Panel title="Passenger manifest" subtitle={`${passengers.length} registered students · ${schedule?.label}`} action={<Link className="sim-inline-link" to="/driver/passengers">Full passenger list <ArrowRight size={14} /></Link>}>
          <div className="sim-driver-passengers">
            {passengers.map((student) => {
              const seatEntry = Object.entries(plan.occupied).find(([, owner]) => owner.studentId === student.id);
              const reservation = Object.entries(plan.reserved).find(([, owner]) => owner.studentId === student.id);
              const pending = Object.entries(plan.pending).find(([, owner]) => owner.studentId === student.id);
              const status = seatEntry ? "On board" : pending ? "Pending" : reservation ? "Reserved" : "Not checked in";
              return <div className="sim-passenger-row" key={student.id}><Avatar name={student.name} /><div className="sim-passenger-info"><strong>{student.name}</strong><small>{student.id} · {student.area}</small></div><span className="sim-passenger-seat">{seatEntry ? `Seat ${seatEntry[0]}` : reservation ? `Seat ${reservation[0]}` : pending ? `Seat ${pending[0]}` : "—"}</span><StatusPill tone={seatEntry ? "green" : pending ? "orange" : "gray"}>{status}</StatusPill></div>;
            })}
            {passengers.length === 0 && <div className="sim-inline-empty">No registered passengers for this schedule.</div>}
          </div>
          <Link className="sim-full-width-link" to="/driver/attendance">Record boarding attendance <ArrowRight size={14} /></Link>
        </Panel>
      </div>

      <div className="sim-dashboard-grid sim-grid-driver-lower">
        <Panel title="Bus seat occupancy" subtitle={`${bus.code} · ${schedule?.label}`}>
          <SeatOccupancy bus={bus} scheduleId={state.selectedScheduleId} selectedSeat={selectedSeat} onSelectSeat={setSelectedSeat} currentStudentId={state.currentStudentId} interactive={false} />
        </Panel>
        <Panel title="Boarding & safety alerts" subtitle="Unauthorized passenger activity is recorded here" action={<Link className="sim-inline-link" to="/driver/notifications">All alerts <ArrowRight size={14} /></Link>}>
          {unauthorized.length === 0 ? <div className="sim-safe-empty"><Check size={18} /><div><strong>No unauthorized boarding attempts</strong><span>Unregistered passengers are rejected before seat assignment.</span></div></div> : <div className="sim-attempt-list">{unauthorized.slice(0, 5).map((attempt) => <div className="sim-attempt-row" key={attempt.id}><span className="sim-attempt-alert"><ShieldAlert size={16} /></span><div><strong>Unregistered passenger blocked</strong><small>{attempt.busCode}{attempt.seatNumber ? ` · attempted seat ${attempt.seatNumber}` : ""} · {attempt.time}</small></div><StatusPill tone="red">Rejected</StatusPill></div>)}</div>}
        </Panel>
      </div>
    </div>
  );
}

export function DriverPassengersPage({ attendanceOnly = false }) {
  const { state, actions } = useSimulator();
  const { user } = useAuth();
  const bus = state.buses.find((entry) => entry.driverId === user?.driverId) || null;
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const passengers = useMemo(() => state.students.filter((student) => student.busId === bus?.id && student.scheduleId === state.selectedScheduleId), [state.students, bus?.id, state.selectedScheduleId]);
  if (!bus) return <div className="sim-page-stack"><PageHeading eyebrow="DRIVER CONSOLE · PASSENGERS" title={attendanceOnly ? "Boarding attendance" : "Passenger manifest"} subtitle="Passenger records are available when a vehicle and route are assigned." /><Panel title="No vehicle assigned"><div className="sim-inline-empty">Contact the transport administrator to confirm your vehicle and route assignment.</div></Panel></div>;
  const filtered = passengers.filter((student) => {
    const status = state.attendance[student.id] || "Not recorded";
    const matches = `${student.name} ${student.id} ${student.area}`.toLowerCase().includes(query.toLowerCase());
    return matches && (filter === "All" || status === filter);
  });
  const present = passengers.filter((student) => state.attendance[student.id] === "Present").length;

  return (
    <div className="sim-page-stack">
      <PageHeading eyebrow={attendanceOnly ? "DRIVER CONSOLE · BOARDING" : "DRIVER CONSOLE · PASSENGER MANIFEST"} title={attendanceOnly ? "Boarding attendance" : "Passenger manifest"} subtitle={`${bus.code} · ${state.schedules.find((schedule) => schedule.id === state.selectedScheduleId)?.label} · ${present} of ${passengers.length} present`} action={<label className="sim-field sim-field-inline"><span>Schedule</span><select value={state.selectedScheduleId} onChange={(event) => actions.setSchedule(event.target.value)}>{state.schedules.map((schedule) => <option key={schedule.id} value={schedule.id}>{schedule.label}</option>)}</select></label>} />
      <div className="sim-attendance-summary"><div><strong>{passengers.length}</strong><span>Registered riders</span></div><div><strong>{present}</strong><span>Present today</span></div><div><strong>{passengers.length - present}</strong><span>Absent / not checked</span></div></div>
      <Panel title="Passenger list" subtitle="Only registered students can occupy a physical seat">
        <div className="sim-table-toolbar"><div className="sim-filter-pills">{["All", "Present", "Absent"].map((item) => <button key={item} className={filter === item ? "sim-filter-active" : ""} onClick={() => setFilter(item)}>{item}</button>)}</div><input className="sim-table-search-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, student ID, or area" /></div>
        <div className="sim-table-scroll"><table className="sim-table"><thead><tr><th>STUDENT</th><th>AREA & PICKUP</th><th>STUDENT ID</th><th>SEAT</th><th>ATTENDANCE</th><th>ACTION</th></tr></thead><tbody>
          {filtered.map((student) => {
            const plan = bus.seatPlans[state.selectedScheduleId] || { occupied: {}, reserved: {}, pending: {} };
            const seat = Object.entries(plan.occupied).find(([, owner]) => owner.studentId === student.id)?.[0] || Object.entries(plan.reserved).find(([, owner]) => owner.studentId === student.id)?.[0] || Object.entries(plan.pending).find(([, owner]) => owner.studentId === student.id)?.[0];
            const status = state.attendance[student.id] || "Absent";
            return <tr key={student.id}><td><div className="sim-table-person"><Avatar name={student.name} /><span><strong>{student.name}</strong><small>{student.phone}</small></span></div></td><td>{student.area}<small>{student.pickupPoint}</small></td><td><code>{student.id}</code></td><td>{seat ? `Seat ${seat}` : "—"}</td><td><StatusPill tone={status === "Present" ? "green" : "gray"}>{status}</StatusPill></td><td><div className="sim-attendance-actions"><button className={status === "Present" ? "sim-attendance-selected" : ""} onClick={() => actions.setAttendance(student.id, "Present")} aria-label={`Mark ${student.name} present`}>Present</button><button className={status === "Absent" ? "sim-attendance-absent" : ""} onClick={() => actions.setAttendance(student.id, "Absent")} aria-label={`Mark ${student.name} absent`}>Absent</button></div></td></tr>;
          })}
          {filtered.length === 0 && <tr><td colSpan="6">No passengers match this filter.</td></tr>}
        </tbody></table></div>
      </Panel>
      <div className="sim-safety-note"><ShieldAlert size={16} /><span>Occupancy is managed in the shared seat simulator. An attendance mark cannot override a seat reservation or bus capacity.</span></div>
    </div>
  );
}

