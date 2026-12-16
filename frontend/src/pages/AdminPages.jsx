import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BusFront,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock3,
  CreditCard,
  Download,
  MapPin,
  Plus,
  Search,
  ShieldAlert,
  Users,
  XCircle,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Link, useParams } from "react-router-dom";
import { useSimulator } from "../context/SimulatorContext.jsx";
import { karachiAreas, pickupPointsByArea } from "../data/transportOptions.js";
import { Avatar, ChatRoom, MetricCard, PageHeading, Panel, StatusPill } from "../components/TransportComponents.jsx";
import Modal from "../components/Modal.jsx";
import { MapCanvas } from "../components/RouteMap.jsx";
import { apiRequest } from "../lib/api.js";

const PIE_COLORS = ["#d96f58", "#468b79", "#e7b15b", "#788ec2"];

export function AdminHome() {
  const { state, actions } = useSimulator();
  const [query, setQuery] = useState("");
  const schedule = state.schedules.find((entry) => entry.id === state.selectedScheduleId);
  const activeBuses = state.buses.filter((bus) => schedule?.buses?.includes(bus.id) || !schedule?.buses);
  const activeJourneyCount = state.buses.filter((bus) => bus.gps.running).length;
  const totalCapacity = activeBuses.reduce((sum, bus) => sum + bus.capacity, 0);
  const registeredDemand = state.students.filter((student) => student.scheduleId === state.selectedScheduleId).length;
  const occupiedTotal = activeBuses.reduce((sum, bus) => sum + Object.keys(bus.seatPlans[state.selectedScheduleId]?.occupied || {}).length, 0);
  const reservedTotal = activeBuses.reduce((sum, bus) => sum + Object.keys(bus.seatPlans[state.selectedScheduleId]?.reserved || {}).length, 0);
  const areaDemand = karachiAreas.slice(0, 8).map((area) => ({
    area: area.replace("Gulistan-e-", "").replace("North Nazimabad", "North Naz."),
    students: state.students.filter((student) => student.area === area && student.scheduleId === state.selectedScheduleId).length,
  })).filter((item) => item.students > 0);
  const fleetRows = activeBuses.map((bus) => {
    const plan = bus.seatPlans[state.selectedScheduleId] || { occupied: {}, reserved: {}, pending: {} };
    const driver = state.drivers.find((entry) => entry.id === bus.driverId);
    return { bus, driver, occupied: Object.keys(plan.occupied).length, reserved: Object.keys(plan.reserved).length, pending: Object.keys(plan.pending).length };
  }).filter(({ bus, driver }) => `${bus.code} ${bus.registration} ${driver?.name || ""}`.toLowerCase().includes(query.toLowerCase()));
  const additionalVanRequired = registeredDemand > totalCapacity;

  return (
    <div className="sim-page-stack">
      <PageHeading eyebrow="TRANSPORT ADMINISTRATION · KARACHI" title={<>IoBM fleet <span className="sim-heading-accent">operations.</span></>} subtitle="A working view of campus vehicles, passenger demand, and payment review." action={<label className="sim-field sim-field-inline"><span>Active schedule</span><select value={state.selectedScheduleId} onChange={(event) => actions.setSchedule(event.target.value)}>{state.schedules.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>} />
      {additionalVanRequired && <div className="sim-capacity-alert"><CircleAlert size={18} /><div><strong>Additional van required for {schedule?.label}</strong><span>{registeredDemand} registered riders exceed the {totalCapacity} seats active on this schedule. Add a vehicle or adjust the schedule.</span></div><Link to="/admin/fleet">Manage fleet <ArrowRight size={14} /></Link></div>}
      <div className="sim-metric-grid">
        <MetricCard label="Registered students" value={state.students.length} note="IoBM transport roster" icon={Users} tone="blue" />
        <MetricCard label="Drivers" value={state.drivers.length} note={`${state.drivers.filter((driver) => driver.status === "On duty").length} currently on duty`} icon={Users} tone="violet" />
        <MetricCard label="Transport buses" value={state.buses.length} note={`${totalCapacity} seats on selected schedule`} icon={BusFront} tone="green" />
        <MetricCard label="Demo trips underway" value={activeJourneyCount} note="Sample journey statuses" icon={Zap} tone="orange" />
      </div>
      <div className="sim-admin-map-grid">
        <Panel title="Fleet route map" subtitle="Select a bus marker to inspect its configured route" action={<span className="sim-tag sim-tag-demo"><i />FIXED ROUTE PREVIEW</span>}>
          <MapCanvas buses={state.buses} activeBusId={state.selectedBusId} routes={state.routes} height={390} onSelectBus={actions.setSelectedBus} />
          <div className="sim-map-status-strip"><span><i className="sim-map-green-dot" />{activeJourneyCount} demo trip{activeJourneyCount === 1 ? "" : "s"} in progress</span><span><i className="sim-map-blue-dot" />{state.buses.length} sample buses</span><span><MapPin size={14} />Karachi route locations</span></div>
        </Panel>
        <div className="sim-page-stack">
          <Panel title="Schedule occupancy" subtitle={`${schedule?.label} · ${occupiedTotal} physically on board`}>
            <div className="sim-occupancy-summary"><div className="sim-occupancy-ring" style={{ "--occupancy": `${Math.min(100, totalCapacity ? occupiedTotal / totalCapacity * 100 : 0)}%` }}><strong>{totalCapacity ? Math.round(occupiedTotal / totalCapacity * 100) : 0}<small>%</small></strong></div><div><strong>{occupiedTotal} occupied seats</strong><span>{reservedTotal} advance reservations · {registeredDemand} students assigned</span><span>{Math.max(0, totalCapacity - occupiedTotal - reservedTotal)} seats available</span></div></div>
            <div className="sim-occupancy-bars">{fleetRows.slice(0, 5).map(({ bus, occupied }) => <div key={bus.id}><span>{bus.code}</span><div><i style={{ width: `${Math.min(100, occupied / bus.capacity * 100)}%` }} /></div><small>{occupied}/{bus.capacity}</small></div>)}</div>
          </Panel>
          <Panel title="Route demand by area" subtitle="Registered riders for selected schedule">
            {areaDemand.length ? <div className="sim-chart-area-small"><ResponsiveContainer width="100%" height={165}><BarChart data={areaDemand} margin={{ top: 4, right: 3, bottom: 0, left: -22 }}><CartesianGrid vertical={false} stroke="#edf1f4" /><XAxis dataKey="area" tick={{ fontSize: 9, fill: "#8290a0" }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} tick={{ fontSize: 8, fill: "#9aa5b2" }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="students" fill="#418b79" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div> : <div className="sim-inline-empty">No registered student demand in this schedule yet.</div>}
          </Panel>
        </div>
      </div>
      <Panel title="Active fleet & seat occupancy" subtitle="Student, reserved, and physical occupancy counters update across dashboards" action={<Link className="sim-inline-link" to="/admin/fleet">Fleet management <ArrowUpRight size={14} /></Link>}>
        <div className="sim-table-toolbar"><span className="sim-table-caption"><CalendarDays size={14} />{schedule?.label} · {schedule?.time}</span><label className="sim-table-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter buses or drivers" /></label></div>
        <div className="sim-table-scroll"><table className="sim-table"><thead><tr><th>BUS / REGISTRATION</th><th>ASSIGNED DRIVER</th><th>ROUTE</th><th>OCCUPIED</th><th>RESERVED</th><th>STATUS</th><th>MANAGE</th></tr></thead><tbody>
          {fleetRows.map(({ bus, driver, occupied, reserved, pending }) => <tr key={bus.id}><td><div className="sim-table-person"><span className="sim-table-bus"><BusFront size={17} /></span><span><strong>{bus.code}</strong><small>{bus.registration} · {bus.capacity} seats</small></span></div></td><td>{driver?.name || "Unassigned"}</td><td>{state.routes.find((route) => route.id === bus.routeId)?.name}</td><td><strong>{occupied}</strong> / {bus.capacity}</td><td>{reserved}{pending > 0 && <span className="sim-pending-inline"> · {pending} pending</span>}</td><td><StatusPill tone={bus.gps.running ? "green" : bus.gps.status === "Stopped" ? "orange" : "blue"}>{bus.gps.status}</StatusPill></td><td><Link className="sim-inline-link" to="/admin/fleet">Seat plan <ArrowRight size={14} /></Link></td></tr>)}
          {fleetRows.length === 0 && <tr><td colSpan="7">No fleet results match your search.</td></tr>}
        </tbody></table></div>
      </Panel>
    </div>
  );
}

export function AdminDirectoryPage({ entity: entityProp }) {
  const { entity: entityParam } = useParams();
  const entity = entityProp || entityParam || "students";
  const { state, actions, refreshTransport } = useSimulator();
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [filter, setFilter] = useState("All");
  const [requestError, setRequestError] = useState("");
  const [saving, setSaving] = useState(false);
  const config = entityConfig(entity);
  const records = state[config.collection] || [];
  const filtered = records.filter((record) => {
    const matchesText = config.searchText(record, state).toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === "All" || (entity === "drivers" ? record.status === filter : entity === "routes" ? record.area === filter : entity === "schedules" ? (record.active ? "Active" : "Paused") === filter : true);
    return matchesText && matchesFilter;
  });

  function openEditor(record) {
    setModal(record ? { ...record, stopsText: record.stops?.join(", ") || "" } : createRecord(entity, state));
  }

  async function saveRecord(event) {
    event.preventDefault();
    const record = { ...modal };
    if (entity === "routes") record.stops = record.stopsText.split(",").map((stop) => stop.trim()).filter(Boolean);
    delete record.stopsText;
    if (entity === "buses") {
      const current = state.buses.find((bus) => bus.id === record.id);
      if (current) {
        const highestAssignedSeat = Object.values(current.seatPlans).flatMap((plan) => [...Object.keys(plan.occupied), ...Object.keys(plan.reserved), ...Object.keys(plan.pending)]).reduce((max, seat) => Math.max(max, Number(seat)), 0);
        if (Number(record.capacity) < highestAssignedSeat) {
          setModal((currentForm) => ({ ...currentForm, formError: `Capacity cannot be below seat ${highestAssignedSeat}, which is already assigned.` }));
          return;
        }
      }
      record.capacity = Number(record.capacity);
    }
    if (entity === "students") record.semester = Number(record.semester);
    delete record.formError;
    setSaving(true);
    setRequestError("");
    try {
      const exists = records.some((entry) => entry.id === record.id);
      await apiRequest(`/admin/transport/${config.collection}${exists ? `/${encodeURIComponent(record.id)}` : ""}`, {
        method: exists ? "PUT" : "POST",
        body: JSON.stringify(record),
      });
      await refreshTransport();
      setModal(null);
    } catch (error) {
      setModal((currentForm) => ({ ...currentForm, formError: error.message }));
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    setRequestError("");
    try {
      await apiRequest(`/admin/transport/${config.collection}/${encodeURIComponent(deleteTarget.id)}`, { method: "DELETE" });
      await refreshTransport();
      setDeleteTarget(null);
    } catch (error) {
      setRequestError(error.message);
    }
  }

  const filters = entity === "drivers" ? ["All", "On duty", "On break"] : entity === "routes" ? ["All", ...new Set(records.map((record) => record.area))] : entity === "schedules" ? ["All", "Active", "Paused"] : ["All"];
  const editFields = entityFields(entity);

  return (
    <div className="sim-page-stack">
      <PageHeading eyebrow="TRANSPORT OPERATIONS · KARACHI" title={config.title} subtitle={config.subtitle} action={<button className="sim-button sim-button-primary" onClick={() => openEditor(null)}><Plus size={16} />Add {config.singular}</button>} />
      {requestError && <p className="sim-auth-message sim-auth-error" role="alert">{requestError}</p>}
      {entity === "buses" && <div className="sim-admin-inline-note"><BusFront size={16} /><span>Assign each vehicle to a driver and route. Seat capacity updates the interactive seating plan for all roles.</span></div>}
      {entity === "routes" && <div className="sim-admin-inline-note"><MapPin size={16} /><span>Maintain the pickup stops and service area used by assigned shuttles.</span></div>}
      {entity === "schedules" && (
        <div className="sim-schedule-summary-grid">{state.schedules.map((schedule) => <button key={schedule.id} className={`sim-schedule-chip${state.selectedScheduleId === schedule.id ? " sim-schedule-chip-active" : ""}`} onClick={() => actions.setSchedule(schedule.id)}><CalendarDays size={16} /><span><strong>{schedule.label}</strong><small>{schedule.time}</small></span><i>{schedule.active ? "Active" : "Paused"}</i></button>)}</div>
      )}
      <Panel title={`${config.title} directory`} subtitle={`${filtered.length} of ${records.length} ${config.plural.toLowerCase()}`}>
        <div className="sim-table-toolbar"><div className="sim-filter-pills">{filters.map((item) => <button key={item} className={filter === item ? "sim-filter-active" : ""} onClick={() => setFilter(item)}>{item}</button>)}</div><label className="sim-table-search"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${config.plural.toLowerCase()}…`} /></label></div>
        <div className="sim-table-scroll"><table className="sim-table"><thead><tr>{config.columns.map((column) => <th key={column}>{column.toUpperCase()}</th>)}<th>ACTIONS</th></tr></thead><tbody>
          {filtered.map((record) => <tr key={record.id}>{config.columns.map((column) => <td key={column}>{renderCell(entity, record, column, state)}</td>)}<td><div className="sim-row-actions"><button className="sim-row-edit" onClick={() => openEditor(record)}>Edit</button><button className="sim-row-delete" aria-label={`Delete ${record.name || record.code || record.id}`} onClick={() => setDeleteTarget(record)}>Delete</button></div></td></tr>)}
          {filtered.length === 0 && <tr><td colSpan={config.columns.length + 1}>No matching {config.plural.toLowerCase()} found.</td></tr>}
        </tbody></table></div>
      </Panel>
      {entity === "buses" && <Panel title="Fleet status & map" subtitle="Click a vehicle marker to select it in the shared simulator"><MapCanvas buses={state.buses} activeBusId={state.selectedBusId} routes={state.routes} height={320} onSelectBus={actions.setSelectedBus} /></Panel>}
      {modal && <Modal title={records.some((entry) => entry.id === modal.id) ? `Edit ${config.singular}` : `Add ${config.singular}`} description="Changes are saved to the UniRide transport database." onClose={() => setModal(null)} size="large">
        <form className="sim-form-grid" onSubmit={saveRecord}>
          {editFields.map((field) => <EntityField key={field.key} field={field} value={modal[field.key] ?? ""} record={modal} state={state} onChange={(value) => setModal((current) => ({
            ...current,
            [field.key]: value,
            ...(entity === "students" && field.key === "area" ? { pickupPoint: (pickupPointsByArea[value] || [])[0] || "" } : {}),
            formError: "",
          }))} />)}
          {modal.formError && <p className="sim-form-error sim-field-wide">{modal.formError}</p>}
          <div className="sim-form-actions sim-field-wide"><button type="button" className="sim-button sim-button-quiet" onClick={() => setModal(null)}>Cancel</button><button type="submit" className="sim-button sim-button-primary" disabled={saving}>{saving ? "Saving…" : `Save ${config.singular}`}</button></div>
        </form>
      </Modal>}
      {deleteTarget && <Modal title={`Remove ${config.singular}?`} description="This removes the transport record from the database. The action cannot be undone." onClose={() => setDeleteTarget(null)} size="small"><div className="sim-delete-confirm"><strong>{deleteTarget.name || deleteTarget.code || deleteTarget.id}</strong><p>Confirm to remove this {config.singular.toLowerCase()}.</p></div><div className="sim-modal-actions"><button className="sim-button sim-button-quiet" onClick={() => setDeleteTarget(null)}>Cancel</button><button className="sim-button sim-button-danger" onClick={confirmDelete}>Remove</button></div></Modal>}
    </div>
  );
}

export function AdminPaymentsPage() {
  const { state, refreshTransport } = useSimulator();
  const [filter, setFilter] = useState("Pending");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [requestError, setRequestError] = useState("");
  const [saving, setSaving] = useState(false);
  const filtered = state.payments.filter((payment) =>
    (filter === "All" || payment.status === filter)
    && `${payment.studentName} ${payment.studentId} ${payment.payerName} ${payment.reference} ${payment.semester}`.toLowerCase().includes(query.toLowerCase()),
  );
  const pending = state.payments.filter((payment) => payment.status === "Pending").length;
  const decide = async (payment, approve) => {
    if (approve) {
      setSaving(true);
      setRequestError("");
      try {
        await apiRequest(`/admin/payments/${encodeURIComponent(payment.id)}`, { method: "PATCH", body: JSON.stringify({ status: "Approved" }) });
        await refreshTransport();
        setSelected(null);
      } catch (error) {
        setRequestError(error.message);
      } finally {
        setSaving(false);
      }
      return;
    }
    setSelected(null);
    setRejecting(payment);
    setRejectionReason("");
  };
  const submitRejection = async (event) => {
    event.preventDefault();
    setSaving(true);
    setRequestError("");
    try {
      await apiRequest(`/admin/payments/${encodeURIComponent(rejecting.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "Rejected", rejectionReason }),
      });
      await refreshTransport();
      setRejecting(null);
      setSelected(null);
      setRejectionReason("");
    } catch (error) {
      setRequestError(error.message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="sim-page-stack">
      <PageHeading eyebrow="FINANCE · MANUAL REVIEW" title="Semester transport payments" subtitle="Compare each student identity, payer title, transaction details, amount, and attached receipt. Verification is manual; no bank is contacted." action={<span className="sim-tag sim-tag-orange"><Clock3 size={13} />{pending} awaiting review</span>} />
      {requestError && <p className="sim-auth-message sim-auth-error" role="alert">{requestError}</p>}
      <div className="sim-metric-grid sim-metric-grid-three"><MetricCard label="Pending verification" value={pending} note="Requires admin action" icon={Clock3} tone="orange" /><MetricCard label="Approved receipts" value={state.payments.filter((payment) => payment.status === "Approved").length} note="Semester records" icon={CheckCircle2} tone="green" /><MetricCard label="Receipts received" value={state.payments.length} note="Across all student accounts" icon={CreditCard} tone="blue" /></div>
      <Panel title="Receipt verification queue" subtitle="Review student ID and account title before approving. Rejections require a reason.">
        <div className="sim-table-toolbar"><div className="sim-filter-pills">{["Pending", "Approved", "Rejected", "All"].map((item) => <button key={item} className={filter === item ? "sim-filter-active" : ""} onClick={() => setFilter(item)}>{item}</button>)}</div><label className="sim-table-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search student or transaction" /></label></div>
        <div className="sim-table-scroll"><table className="sim-table"><thead><tr><th>STUDENT / PAYER</th><th>SEMESTER / AMOUNT</th><th>DATE / METHOD</th><th>TRANSACTION REFERENCE</th><th>RECEIPT</th><th>STATUS</th><th>REVIEW</th></tr></thead><tbody>
          {filtered.map((payment) => <tr key={payment.id}><td><div className="sim-table-person"><Avatar name={payment.studentName} /><span><strong>{payment.studentName}</strong><small>{payment.studentId}</small><small className={payment.studentName.trim().toLowerCase() === payment.payerName.trim().toLowerCase() ? "" : "sim-payment-name-mismatch"}>Account title: {payment.payerName}</small></span></div></td><td><strong>{payment.semester}</strong><small>Rs. {Number(payment.amount).toLocaleString("en-PK")}</small></td><td><strong>{payment.paymentDate}</strong><small>{payment.method}</small></td><td><code>{payment.reference}</code></td><td><button className="sim-receipt-link" onClick={() => setSelected(payment)}><Download size={14} />{payment.receiptName || "View receipt"}</button></td><td><StatusPill tone={payment.status === "Approved" ? "green" : payment.status === "Rejected" ? "red" : "orange"}>{payment.status}</StatusPill></td><td>{payment.status === "Pending" ? <div className="sim-row-actions"><button className="sim-row-approve" onClick={() => setSelected(payment)}>Review</button><button className="sim-row-delete" onClick={() => decide(payment, false)}>Reject</button></div> : <span className="sim-subtle-note">{payment.reviewedAt || "Reviewed"}</span>}</td></tr>)}
          {filtered.length === 0 && <tr><td colSpan="7">No receipts match this filter.</td></tr>}
        </tbody></table></div>
      </Panel>
      {selected && <Modal title="Review semester receipt" description={`${selected.studentName} · ${selected.studentId} · ${selected.semester}`} onClose={() => setSelected(null)} size="large">
        <div className="sim-admin-payment-review">
          <div className="sim-payment-review-details">
            <PaymentDetail label="Registered student" value={selected.studentName} />
            <PaymentDetail label="Student ID" value={selected.studentId} />
            <PaymentDetail label="Payer/account title" value={selected.payerName} />
            <PaymentDetail label="Transaction/reference ID" value={selected.reference} />
            <PaymentDetail label="Payment date" value={selected.paymentDate} />
            <PaymentDetail label="Amount paid" value={`Rs. ${Number(selected.amount).toLocaleString("en-PK")}`} />
            <PaymentDetail label="Bank/payment method" value={selected.method} />
            <PaymentDetail label="Semester" value={selected.semester} />
          </div>
          <div className="sim-payment-receipt-preview">
            <strong>{selected.receiptName || "Receipt attachment"}</strong>
            {selected.receiptDataUrl?.startsWith("data:image/")
              ? <img src={selected.receiptDataUrl} alt={`Receipt uploaded by ${selected.studentName}`} />
              : selected.receiptDataUrl?.startsWith("data:application/pdf")
                ? <iframe src={selected.receiptDataUrl} title={`Receipt uploaded by ${selected.studentName}`} />
                : <p>No receipt attachment was provided with this record.</p>}
          </div>
          {selected.status === "Pending" && <div className="sim-form-actions sim-field-wide"><button className="sim-button sim-button-danger" disabled={saving} onClick={() => decide(selected, false)}>Reject receipt</button><button className="sim-button sim-button-primary" disabled={saving} onClick={() => decide(selected, true)}>Approve receipt</button></div>}
          {selected.rejectionReason && <p className="sim-auth-message sim-auth-error">Rejection reason: {selected.rejectionReason}</p>}
        </div>
      </Modal>}
      {rejecting && <Modal title="Reject semester payment" description={`${rejecting.studentName} · ${rejecting.studentId} · ${rejecting.reference}`} onClose={() => setRejecting(null)} size="small">
        <form className="sim-form-grid" onSubmit={submitRejection}>
          <label className="sim-field sim-field-wide"><span>Reason for rejection</span><textarea value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} rows={4} maxLength={500} placeholder="Explain what needs to be corrected." required /></label>
          <div className="sim-form-actions sim-field-wide"><button type="button" className="sim-button sim-button-quiet" onClick={() => setRejecting(null)}>Cancel</button><button type="submit" className="sim-button sim-button-danger" disabled={saving}>{saving ? "Saving…" : "Reject and notify student"}</button></div>
        </form>
      </Modal>}
    </div>
  );
}

function PaymentDetail({ label, value }) {
  return <div className="sim-payment-detail"><span>{label}</span><strong>{value || "—"}</strong></div>;
}

export function AdminAlertsPage() {
  const { state, actions } = useSimulator();
  const schedule = state.schedules.find((entry) => entry.id === state.selectedScheduleId);
  const activeBuses = state.buses.filter((bus) => schedule?.buses?.includes(bus.id) || !schedule?.buses);
  const demand = state.students.filter((student) => student.scheduleId === state.selectedScheduleId).length;
  const capacity = activeBuses.reduce((sum, bus) => sum + bus.capacity, 0);
  const vanNeeded = demand > capacity;
  const pendingRequests = state.buses.flatMap((bus) => Object.entries(bus.seatPlans[state.selectedScheduleId]?.pending || {}).map(([seat, owner]) => ({ bus, seat, owner })));
  return (
    <div className="sim-page-stack">
      <PageHeading eyebrow="FLEET SAFETY · CAPACITY" title="Alerts & seat approvals" subtitle="Review unauthorized boarding attempts, pending seat requests, and transport capacity." action={<label className="sim-field sim-field-inline"><span>Schedule</span><select value={state.selectedScheduleId} onChange={(event) => actions.setSchedule(event.target.value)}>{state.schedules.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>} />
      <div className={`sim-van-indicator ${vanNeeded ? "sim-van-required" : "sim-van-clear"}`}><span>{vanNeeded ? <CircleAlert size={21} /> : <CheckCircle2 size={21} />}</span><div><strong>{vanNeeded ? "Additional van required" : "Current capacity covers registered demand"}</strong><small>{demand} registered riders · {capacity} seats across {activeBuses.length} scheduled vehicles · {schedule?.label}</small></div><Link to="/admin/fleet">{vanNeeded ? "Add vehicle" : "Review fleet"} <ArrowRight size={14} /></Link></div>
      <div className="sim-dashboard-grid sim-grid-alerts">
        <Panel title="Unauthorized boarding attempts" subtitle={`${state.unauthorizedAttempts.length} rejected attempt${state.unauthorizedAttempts.length === 1 ? "" : "s"} · occupancy never exceeds vehicle capacity`}>
          {state.unauthorizedAttempts.length ? <div className="sim-attempt-list">{state.unauthorizedAttempts.map((attempt) => <div className="sim-attempt-row" key={attempt.id}><span className="sim-attempt-alert"><ShieldAlert size={17} /></span><div><strong>Passenger not on registered roster</strong><small>{attempt.busCode}{attempt.seatNumber ? ` · attempted seat ${attempt.seatNumber}` : ""} · {attempt.time}</small></div><StatusPill tone="red">Rejected</StatusPill></div>)}</div> : <div className="sim-safe-empty"><CheckCircle2 size={19} /><div><strong>No unauthorized attempts</strong><span>Security simulator events will appear here.</span></div></div>}
        </Panel>
        <Panel title="Advance seat reservations" subtitle="Yellow seats are waiting for review">
          {pendingRequests.length ? <div className="sim-attempt-list">{pendingRequests.map(({ bus, seat, owner }) => <div className="sim-pending-request" key={`${bus.id}-${seat}`}><div><strong>{owner.name}</strong><small>{owner.studentId} · {bus.code} · seat {seat}</small></div><div className="sim-row-actions"><button className="sim-row-approve" onClick={() => actions.reviewReservation(bus.id, state.selectedScheduleId, seat, true)}>Approve</button><button className="sim-row-delete" onClick={() => actions.reviewReservation(bus.id, state.selectedScheduleId, seat, false)}>Reject</button></div></div>)}</div> : <div className="sim-inline-empty">No pending requests for {schedule?.label}.</div>}
        </Panel>
      </div>
      <Panel title="Seat capacity monitor" subtitle="Current per-bus capacity; attempted unauthorized entries do not count as passengers">
        <div className="sim-table-scroll"><table className="sim-table"><thead><tr><th>BUS</th><th>CAPACITY</th><th>OCCUPIED</th><th>RESERVED</th><th>AVAILABLE</th><th>UTILIZATION</th></tr></thead><tbody>
          {activeBuses.map((bus) => {
            const plan = bus.seatPlans[state.selectedScheduleId] || { occupied: {}, reserved: {}, pending: {} };
            const occupied = Object.keys(plan.occupied).length;
            const reserved = Object.keys(plan.reserved).length;
            const pending = Object.keys(plan.pending).length;
            const free = Math.max(0, bus.capacity - occupied - reserved - pending);
            return <tr key={bus.id}><td><strong>{bus.code}</strong><small>{bus.registration}</small></td><td>{bus.capacity} seats</td><td><strong>{occupied}</strong></td><td>{reserved} reserved · {pending} pending</td><td>{free}</td><td><div className="sim-table-progress"><span><i style={{ width: `${Math.min(100, (occupied + reserved + pending) / bus.capacity * 100)}%` }} /></span><small>{Math.round((occupied + reserved + pending) / bus.capacity * 100)}%</small></div></td></tr>;
          })}
        </tbody></table></div>
      </Panel>
    </div>
  );
}

export function AdminAnalyticsPage() {
  const { state, actions } = useSimulator();
  const [databaseReports, setDatabaseReports] = useState(null);
  const [reportError, setReportError] = useState("");
  useEffect(() => {
    let active = true;
    apiRequest("/admin/reports")
      .then(({ reports }) => { if (active) setDatabaseReports(reports); })
      .catch((error) => { if (active) setReportError(error.message); });
    return () => { active = false; };
  }, []);
  const schedule = state.schedules.find((entry) => entry.id === state.selectedScheduleId);
  const occupancyData = state.buses.map((bus) => {
    const plan = bus.seatPlans[state.selectedScheduleId] || { occupied: {}, reserved: {}, pending: {} };
    return { bus: bus.code.replace("IOBM-", ""), occupied: Object.keys(plan.occupied).length, reserved: Object.keys(plan.reserved).length, available: Math.max(0, bus.capacity - Object.keys(plan.occupied).length - Object.keys(plan.reserved).length - Object.keys(plan.pending).length) };
  });
  const areaData = karachiAreas.map((area) => ({ area: area.replace("Gulistan-e-", "").replace("North Nazimabad", "North Naz."), riders: state.students.filter((student) => student.area === area && student.scheduleId === state.selectedScheduleId).length })).filter((item) => item.riders > 0);
  const paymentSemesters = [...new Set(state.payments.map((payment) => payment.semester))];
  const paymentData = paymentSemesters.map((semester) => ({
    semester,
    approved: state.payments.filter((payment) => payment.semester === semester && payment.status === "Approved").reduce((sum, payment) => sum + Number(payment.amount), 0),
    pending: state.payments.filter((payment) => payment.semester === semester && payment.status === "Pending").reduce((sum, payment) => sum + Number(payment.amount), 0),
  }));
  const paymentStatus = ["Approved", "Pending", "Rejected"].map((status) => ({ name: status, value: state.payments.filter((payment) => payment.status === status).length }));
  return (
    <div className="sim-page-stack">
      <PageHeading eyebrow="OPERATIONS INTELLIGENCE · KARACHI" title="Transport analytics" subtitle="Seat utilization, route demand, and PKR fee reports from configured transport records." action={<label className="sim-field sim-field-inline"><span>Schedule</span><select value={state.selectedScheduleId} onChange={(event) => actions.setSchedule(event.target.value)}>{state.schedules.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>} />
      <div className="sim-metric-grid sim-metric-grid-three"><MetricCard label="Seat utilization" value={`${Math.round(occupancyData.reduce((sum, item) => sum + item.occupied, 0) / Math.max(state.buses.reduce((sum, bus) => sum + bus.capacity, 0), 1) * 100)}%`} note={schedule?.label} icon={BusFront} tone="green" /><MetricCard label="Area demand" value={state.students.filter((student) => student.scheduleId === state.selectedScheduleId).length} note="Registered riders" icon={Users} tone="blue" /><MetricCard label="Pending payments" value={state.payments.filter((payment) => payment.status === "Pending").length} note="Awaiting receipt review" icon={CreditCard} tone="orange" /></div>
      {databaseReports && (
        <Panel title="MongoDB aggregation reports" subtitle="Server-side reports generated from real transport records">
          <div className="sim-metric-grid sim-metric-grid-three">
            <MetricCard label="Payments recorded" value={databaseReports.paymentSummary.totalPayments} note={`Rs. ${Number(databaseReports.paymentSummary.totalAmount).toLocaleString("en-PK")} total`} icon={CreditCard} tone="blue" />
            <MetricCard label="Approved payments" value={databaseReports.paymentSummary.approvedPayments} note={`Rs. ${Number(databaseReports.paymentSummary.approvedAmount).toLocaleString("en-PK")} approved`} icon={CreditCard} tone="green" />
            <MetricCard label="Pending payments" value={databaseReports.paymentSummary.pendingPayments} note={`Rs. ${Number(databaseReports.paymentSummary.pendingAmount).toLocaleString("en-PK")} pending`} icon={CreditCard} tone="orange" />
            <MetricCard label="Residential areas" value={databaseReports.studentsByArea.length} note={`${databaseReports.routeStudentCount.length} routes represented`} icon={Users} tone="violet" />
            <MetricCard label="Bus-schedule rows" value={databaseReports.busOccupancy.length} note="Seat occupancy aggregates" icon={BusFront} tone="green" />
            <MetricCard label="Attendance groups" value={databaseReports.attendanceSummary.length} note="Schedule and status combinations" icon={Users} tone="blue" />
          </div>
        </Panel>
      )}
      {reportError && <p className="sim-auth-message sim-auth-error" role="alert">{reportError}</p>}
      <div className="sim-chart-grid">
        <Panel title="Seat occupancy by bus" subtitle="Reserved and physical occupancy for current schedule"><ResponsiveContainer width="100%" height={300}><BarChart data={occupancyData} margin={{ top: 12, right: 12, bottom: 4, left: -12 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f4" /><XAxis dataKey="bus" tick={{ fontSize: 10, fill: "#758396" }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} tick={{ fontSize: 9, fill: "#9aa5b2" }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="occupied" name="Physically occupied" stackId="a" fill="#db7561" radius={[0, 0, 0, 0]} /><Bar dataKey="reserved" name="Reserved" stackId="a" fill="#4a8cc4" /><Bar dataKey="available" name="Available" stackId="a" fill="#dfe5e9" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></Panel>
        <Panel title="Rider demand by Karachi area" subtitle={`${schedule?.label} · registered student pickup areas`}><ResponsiveContainer width="100%" height={300}><BarChart data={areaData} margin={{ top: 12, right: 12, bottom: 4, left: -12 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f4" /><XAxis dataKey="area" tick={{ fontSize: 9, fill: "#758396" }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} tick={{ fontSize: 9, fill: "#9aa5b2" }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="riders" name="Registered students" fill="#478c7a" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></Panel>
        <Panel title="Semester transport fee verification" subtitle="Receipt totals in PKR, grouped by academic semester"><ResponsiveContainer width="100%" height={275}><AreaChart data={paymentData} margin={{ top: 12, right: 12, bottom: 4, left: 8 }}><defs><linearGradient id="approvedGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#428c79" stopOpacity={0.24} /><stop offset="95%" stopColor="#428c79" stopOpacity={0.02} /></linearGradient><linearGradient id="pendingGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#e9ac5b" stopOpacity={0.2} /><stop offset="95%" stopColor="#e9ac5b" stopOpacity={0.02} /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f4" /><XAxis dataKey="semester" tick={{ fontSize: 10, fill: "#758396" }} axisLine={false} tickLine={false} /><YAxis tickFormatter={(value) => `Rs.${value / 1000}k`} tick={{ fontSize: 9, fill: "#9aa5b2" }} axisLine={false} tickLine={false} /><Tooltip formatter={(value) => `Rs. ${Number(value).toLocaleString("en-PK")}`} /><Area type="monotone" dataKey="approved" name="Approved" stroke="#428c79" fill="url(#approvedGradient)" strokeWidth={2} /><Area type="monotone" dataKey="pending" name="Pending" stroke="#e0a34e" fill="url(#pendingGradient)" strokeWidth={2} /></AreaChart></ResponsiveContainer></Panel>
        <Panel title="Payment verification status" subtitle="Review distribution across submitted receipts"><div className="sim-payment-chart"><ResponsiveContainer width="58%" height={240}><PieChart><Pie data={paymentStatus} dataKey="value" nameKey="name" innerRadius={58} outerRadius={84} paddingAngle={4}>{paymentStatus.map((entry, index) => <Cell key={entry.name} fill={PIE_COLORS[index]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer><div className="sim-chart-legend">{paymentStatus.map((entry, index) => <div key={entry.name}><i style={{ background: PIE_COLORS[index] }} /><span>{entry.name}</span><strong>{entry.value}</strong></div>)}</div></div></Panel>
      </div>
      <div className="sim-admin-export-note"><CircleAlert size={15} />Financial and transport reports use the seeded UniRide demo records. Vehicle positions are fixed sample locations; no GPS feed is required.</div>
    </div>
  );
}

export function AdminChatsPage() {
  return <div className="sim-page-stack"><PageHeading eyebrow="STUDENT COMMUNITIES · ADMIN ACCESS" title="Area group chats" subtitle="Transport admins can access every IoBM pickup-area group and post service notices." /><Panel className="sim-chat-panel"><ChatRoom allowAllAreas /></Panel></div>;
}

function entityConfig(entity) {
  const configs = {
    students: { entity: "student", collection: "students", singular: "student", plural: "Students", title: "Students", subtitle: "Manage student profiles, pickup allocation, route, schedule, and transport assignment.", columns: ["STUDENT", "STUDENT ID", "DEPARTMENT", "AREA / PICKUP", "SCHEDULE", "BUS"], searchText: (row) => `${row.name} ${row.id} ${row.phone} ${row.area} ${row.department}` },
    drivers: { entity: "driver", collection: "drivers", singular: "driver", plural: "Drivers", title: "Drivers", subtitle: "Manage driver contacts, status, licensing, and assigned vehicles.", columns: ["DRIVER", "DRIVER ID", "CONTACT", "LICENSE", "ASSIGNED BUS", "STATUS"], searchText: (row) => `${row.name} ${row.id} ${row.phone} ${row.license}` },
    buses: { entity: "bus", collection: "buses", singular: "bus", plural: "Buses", title: "Fleet & vehicles", subtitle: "Manage IoBM vehicles, seating capacity, driver assignment, and route allocation.", columns: ["VEHICLE", "REGISTRATION", "CAPACITY", "ASSIGNED DRIVER", "ROUTE", "STATUS"], searchText: (row, store) => `${row.code} ${row.registration} ${store.drivers.find((driver) => driver.id === row.driverId)?.name || ""}` },
    routes: { entity: "route", collection: "routes", singular: "route", plural: "Routes", title: "Routes & pickup points", subtitle: "Manage Karachi service zones, stops, and the IoBM Korangi Creek destination.", columns: ["ROUTE", "AREA", "PICKUP STOPS", "ASSIGNED BUSES", "STATUS"], searchText: (row, store) => `${row.name} ${row.area} ${row.stops.join(" ")} ${store.buses.filter((bus) => bus.routeId === row.id).map((bus) => bus.code).join(" ")}` },
    schedules: { entity: "schedule", collection: "schedules", singular: "schedule", plural: "Schedules", title: "Weekly schedules", subtitle: "Configure weekly journey calendars and the fleet assigned to each service.", columns: ["SCHEDULE", "OPERATING HOURS", "ASSIGNED FLEET", "REGISTERED RIDERS", "STATUS"], searchText: (row, store) => `${row.label} ${row.time} ${store.students.filter((student) => student.scheduleId === row.id).map((student) => student.name).join(" ")}` },
  };
  return configs[entity] || configs.students;
}

function entityFields(entity) {
  const commonId = { key: "id", label: "Record ID", type: "text", required: true };
  const fields = {
    students: [commonId, { key: "name", label: "Student name", type: "text", required: true }, { key: "department", label: "Department", type: "text", required: true }, { key: "semester", label: "Semester", type: "number", required: true }, { key: "phone", label: "Pakistani mobile number", type: "tel", required: true }, { key: "area", label: "Residential area", type: "area" }, { key: "pickupPoint", label: "Pickup point", type: "pickup" }, { key: "routeId", label: "Preferred route", type: "route" }, { key: "scheduleId", label: "Weekly schedule", type: "schedule" }, { key: "busId", label: "Assigned bus", type: "bus" }],
    drivers: [commonId, { key: "name", label: "Driver name", type: "text", required: true }, { key: "phone", label: "Contact number", type: "tel", required: true }, { key: "license", label: "Driving licence", type: "text", required: true }, { key: "status", label: "Duty status", type: "select", options: ["On duty", "On break", "Off duty"] }, { key: "busId", label: "Assigned bus", type: "bus" }, { key: "routeId", label: "Assigned route", type: "route" }, { key: "photo", label: "Profile photo URL", type: "url" }],
    buses: [commonId, { key: "code", label: "Fleet code", type: "text", required: true }, { key: "registration", label: "Registration number", type: "text", required: true }, { key: "capacity", label: "Seat capacity", type: "number", required: true, min: 4, max: 60 }, { key: "driverId", label: "Assigned driver", type: "driver" }, { key: "routeId", label: "Assigned route", type: "route" }],
    routes: [commonId, { key: "name", label: "Route name", type: "text", required: true }, { key: "area", label: "Pickup area", type: "area" }, { key: "stopsText", label: "Stops (comma separated)", type: "textarea", wide: true, required: true }],
    schedules: [commonId, { key: "label", label: "Schedule name", type: "text", required: true }, { key: "short", label: "Short label", type: "text", required: true }, { key: "time", label: "Operating hours", type: "text", required: true }, { key: "buses", label: "Assigned fleet", type: "bus-multi", wide: true }, { key: "active", label: "Service status", type: "select", options: ["Active", "Paused"] }],
  };
  return fields[entity] || fields.students;
}

function createRecord(entity, state) {
  const stamp = Date.now();
  if (entity === "students") return { id: `IOBM-${stamp.toString().slice(-6)}`, name: "", email: "", department: "", semester: 1, phone: "", area: "", pickupPoint: "", routeId: "", scheduleId: "", busId: "" };
  if (entity === "drivers") return { id: `DRV-${stamp.toString().slice(-3)}`, name: "", phone: "", license: "", status: "Active", busId: "", routeId: "", photo: "" };
  if (entity === "buses") return { id: `bus-${stamp}`, code: "", registration: "", capacity: 21, driverId: "", routeId: "", status: "Not started", seatPlans: Object.fromEntries(state.schedules.map((schedule) => [schedule.id, { occupied: {}, reserved: {}, pending: {} }])), gps: { progress: 0, running: false, status: "Not started", speed: 0, stopIndex: 0 } };
  if (entity === "routes") return { id: `route-${stamp}`, name: "", area: "", stopsText: "", stops: [], coordinates: [], color: "#147d78" };
  return { id: `schedule-${stamp}`, label: "", short: "", time: "", active: true, buses: [] };
}

function renderCell(entity, record, column, state) {
  if (column === "STUDENT") return <div className="sim-table-person"><Avatar name={record.name} /><span><strong>{record.name}</strong><small>{record.email}</small></span></div>;
  if (column === "DRIVER") return <div className="sim-table-person"><Avatar name={record.name} photo={record.photo} /><span><strong>{record.name}</strong><small>{record.status}</small></span></div>;
  if (column === "VEHICLE") return <div className="sim-table-person"><span className="sim-table-bus"><BusFront size={17} /></span><span><strong>{record.code}</strong><small>{record.registration}</small></span></div>;
  if (column === "ROUTE") return <div><strong>{record.name}</strong><small>{record.stops?.length || 0} pickup stops</small></div>;
  if (column === "STUDENT ID" || column === "DRIVER ID") return <code>{record.id}</code>;
  if (column === "DEPARTMENT") return <div>{record.department}<small>Semester {record.semester}</small></div>;
  if (column === "AREA / PICKUP") return <div>{record.area}<small>{record.pickupPoint}</small></div>;
  if (column === "SCHEDULE") return entity === "schedules"
    ? <div><strong>{record.label}</strong><small>{record.short}</small></div>
    : <span>{state.schedules.find((schedule) => schedule.id === record.scheduleId)?.short || "Not set"}</span>;
  if (column === "BUS") return <span>{state.buses.find((bus) => bus.id === record.busId)?.code || "Unassigned"}</span>;
  if (column === "CONTACT") return record.phone;
  if (column === "LICENSE") return <code>{record.license}</code>;
  if (column === "ASSIGNED BUS") return <span>{state.buses.find((bus) => bus.id === record.busId)?.code || "Unassigned"}</span>;
  if (column === "ASSIGNED DRIVER") return <span>{state.drivers.find((driver) => driver.id === record.driverId)?.name || "Unassigned"}</span>;
  if (column === "CAPACITY") return <strong>{record.capacity} seats</strong>;
  if (column === "AREA") return record.area;
  if (column === "PICKUP STOPS") return <span>{record.stops?.slice(0, 3).join(" · ")}{record.stops?.length > 3 ? ` +${record.stops.length - 3}` : ""}</span>;
  if (column === "ASSIGNED BUSES") return <span>{state.buses.filter((bus) => bus.routeId === record.id).map((bus) => bus.code).join(", ") || "No buses"}</span>;
  if (column === "OPERATING HOURS") return record.time;
  if (column === "REGISTERED RIDERS") return state.students.filter((student) => student.scheduleId === record.id).length;
  if (column === "STATUS") return <StatusPill tone={record.active === false ? "gray" : record.status === "On break" ? "orange" : "green"}>{record.active === false ? "Paused" : record.status || "Active"}</StatusPill>;
  return record[column.toLowerCase()] ?? record.id;
}

function EntityField({ field, value, record, state, onChange }) {
  let options = field.options || [];
  const fieldValue = field.key === "active" ? (value ? "Active" : "Paused") : value;
  if (field.type === "area") options = karachiAreas;
  if (field.type === "route") options = state.routes.map((route) => ({ value: route.id, label: `${route.name} · ${route.area}` }));
  if (field.type === "bus") options = state.buses.map((bus) => ({ value: bus.id, label: `${bus.code} · ${bus.registration || "Registration pending"}` }));
  if (field.type === "driver") options = state.drivers.map((driver) => ({ value: driver.id, label: driver.name }));
  if (field.type === "schedule") options = state.schedules.map((schedule) => ({ value: schedule.id, label: schedule.label }));
  if (field.type === "pickup") options = pickupPointsByArea[record.area] || pickupPointsByArea["Gulshan-e-Iqbal"];
  const label = <span>{field.label}{field.required && <b> *</b>}</span>;
  if (field.type === "textarea") return <label className={`sim-field${field.wide ? " sim-field-wide" : ""}`}>{label}<textarea value={value} onChange={(event) => onChange(event.target.value)} required={field.required} rows={3} /></label>;
  if (field.type === "bus-multi") {
    return <label className={`sim-field${field.wide ? " sim-field-wide" : ""}`}>{label}<select multiple value={value || []} onChange={(event) => onChange(Array.from(event.target.selectedOptions, (option) => option.value))}>{state.buses.map((bus) => <option key={bus.id} value={bus.id}>{bus.code} · {bus.registration}</option>)}</select><small>Hold Ctrl (Windows) or Command (Mac) to select several buses.</small></label>;
  }
  if (["select", "area", "route", "bus", "driver", "schedule", "pickup"].includes(field.type)) {
    return <label className={`sim-field${field.wide ? " sim-field-wide" : ""}`}>{label}<select value={fieldValue} onChange={(event) => onChange(field.type === "select" && field.key === "active" ? event.target.value === "Active" : event.target.value)}>{options.map((option) => typeof option === "string" ? <option key={option}>{option}</option> : <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>;
  }
  return <label className={`sim-field${field.wide ? " sim-field-wide" : ""}`}>{label}<input type={field.type || "text"} value={value} onChange={(event) => onChange(field.type === "number" ? Number(event.target.value) : event.target.value)} required={field.required} min={field.min} max={field.max} readOnly={field.key === "id" && Boolean(value)} /></label>;
}
