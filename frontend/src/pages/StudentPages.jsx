import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BusFront,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  MapPin,
  MessageCircle,
  Navigation,
  ReceiptText,
  ShieldCheck,
  ShieldAlert,
  UserRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useSimulator } from "../context/SimulatorContext.jsx";
import { karachiAreas, pickupPointsByArea } from "../data/transportOptions.js";
import { ACTIVE_TRANSPORT_SEMESTER, hasApprovedSemesterPayment, SEMESTER_TRANSPORT_FEE } from "../data/semesterPayments.js";
import { Avatar, ChatRoom, EmptyState, MetricCard, PageHeading, Panel, StatusPill } from "../components/TransportComponents.jsx";
import Modal from "../components/Modal.jsx";
import RouteMap from "../components/RouteMap.jsx";
import SeatOccupancy from "../components/SeatOccupancy.jsx";
import MobilityArtwork from "../components/MobilityArtwork.jsx";
import { apiRequest } from "../lib/api.js";

export function StudentHome() {
  const { state, currentStudent, actions } = useSimulator();
  const bus = state.buses.find((entry) => entry.id === currentStudent?.busId) || null;
  const driver = state.drivers.find((entry) => entry.id === bus?.driverId);
  const selectedSchedule = state.schedules.find((entry) => entry.id === state.selectedScheduleId);
  const plan = bus?.seatPlans?.[state.selectedScheduleId] || { occupied: {}, reserved: {}, pending: {} };
  const semesterPayment = state.payments.find((payment) => payment.studentId === currentStudent?.id && payment.semester === ACTIVE_TRANSPORT_SEMESTER);
  const paymentStatus = hasApprovedSemesterPayment(state.payments, currentStudent?.id) ? "Approved" : semesterPayment?.status || "Not submitted";
  const myOccupiedSeat = Object.entries(plan.occupied).find(([, owner]) => owner.studentId === currentStudent.id)?.[0];
  const myReservedSeat = Object.entries(plan.reserved).find(([, owner]) => owner.studentId === currentStudent.id)?.[0];
  const myPendingSeat = Object.entries(plan.pending).find(([, owner]) => owner.studentId === currentStudent.id)?.[0];
  const [selectedSeat, setSelectedSeat] = useState(Number(myOccupiedSeat || myReservedSeat || myPendingSeat || 8));
  const [boardingModal, setBoardingModal] = useState(false);

  useEffect(() => setSelectedSeat(Number(myOccupiedSeat || myReservedSeat || myPendingSeat || 8)), [bus?.id, state.selectedScheduleId, myOccupiedSeat, myReservedSeat, myPendingSeat]);

  if (!bus) return (
    <div className="sim-page-stack">
      <PageHeading eyebrow="STUDENT TRANSPORT · KARACHI" title={<>Your campus, <span className="sim-heading-accent">in motion.</span></>} subtitle={`Welcome, ${currentStudent?.name || "student"}. Your account is active and your transport access is ready.`} />
      <Panel title="Your shuttle assignment" subtitle="Your campus journey will appear here once transport operations assigns a route and vehicle.">
        <EmptyState title="No shuttle assigned yet" description="Your pickup, route, schedule, seat selection, and sample journey map will be available after the transport office assigns your account to a service." />
      </Panel>
    </div>
  );

  return (
    <div className="sim-page-stack">
      <PageHeading
        eyebrow="IOBM TRANSPORT · KARACHI"
        title={<>Assalam-o-alaikum, <span className="sim-heading-accent">{currentStudent.name.split(" ")[0]}.</span></>}
        subtitle="Your IoBM commute, campus shuttle, and ride details — all in one place."
        action={<Link className="sim-button sim-button-primary" to="/student/seats"><BusFront size={16} />Manage my seat</Link>}
      />
      <section className="sim-student-banner">
        <div className="sim-student-banner-copy">
          <span className="sim-overline">TODAY’S CAMPUS COMMUTE</span>
          <h2>One less thing to worry about.</h2>
          <p>{bus.code} is scheduled from {currentStudent.pickupPoint}. Follow its route status in your journey view.</p>
          <div className="sim-banner-meta"><span><CalendarDays size={14} />{selectedSchedule?.short || "Schedule pending"}</span><span><Clock3 size={14} />{selectedSchedule?.time || "Time pending"}</span><span><MapPin size={14} />{currentStudent.area}</span></div>
        </div>
        <MobilityArtwork variant="city" className="sim-banner-art" />
        <Link className="sim-banner-link" to="/student/live-journey">View sample route <ArrowRight size={15} /></Link>
      </section>

      <div className="sim-metric-grid">
        <MetricCard label="Assigned shuttle" value={bus.code} note={bus.registration} icon={BusFront} tone="blue" />
        <MetricCard label="Seat status" value={myOccupiedSeat ? `Occupied · ${myOccupiedSeat}` : myPendingSeat ? `Pending · ${myPendingSeat}` : myReservedSeat ? `Reserved · ${myReservedSeat}` : "Not reserved"} note={`${selectedSchedule?.short || "Mon · Wed"} schedule`} icon={ArmchairIcon} tone="violet" />
        <MetricCard label="Semester payment" value={paymentStatus} note={ACTIVE_TRANSPORT_SEMESTER} icon={CreditCard} tone={paymentStatus === "Approved" ? "green" : "orange"} />
        <MetricCard label="Attendance" value={`${state.journeys.filter((journey) => journey.attendance === "Present").length}/${state.journeys.length}`} note="Recorded journeys" icon={CheckCircle2} tone="green" />
      </div>

      <div className="sim-dashboard-grid sim-grid-student-main">
        <Panel title="My transport profile" subtitle="Your registered IoBM student and pickup details" action={<Link className="sim-inline-link" to="/student/seats#preferences">Edit preferences <ArrowUpRight size={14} /></Link>}>
          <div className="sim-student-profile">
            <Avatar name={currentStudent.name} size="large" />
            <div className="sim-student-identity"><h3>{currentStudent.name}</h3><span>{currentStudent.id}</span></div>
            <span className="sim-tag sim-tag-green"><i />Registered</span>
          </div>
          <div className="sim-profile-details">
            <Detail label="Department" value={currentStudent.department} />
            <Detail label="Semester" value={`${currentStudent.semester}th semester`} />
            <Detail label="Mobile" value={currentStudent.phone} />
            <Detail label="Email" value={currentStudent.email} />
            <Detail label="Pickup point" value={`${currentStudent.pickupPoint}, ${currentStudent.area}`} />
            <Detail label="Preferred route" value={state.routes.find((route) => route.id === currentStudent.routeId)?.name || "Gulshan Express"} />
          </div>
        </Panel>
        <Panel title="Assigned driver & vehicle" subtitle="Your current campus shuttle assignment">
          <div className="sim-driver-card">
            <Avatar name={driver?.name || "Driver"} photo={driver?.photo} size="xlarge" />
            <div className="sim-driver-info"><h3>{driver?.name || "Driver not assigned"}</h3><span>IoBM transport driver · {driver?.id}</span><a href={`tel:${driver?.phone || ""}`}>{driver?.phone || "Contact not available"}</a></div>
            <StatusPill tone={bus.gps.status === "Stopped" ? "orange" : "green"}>{bus.gps.status === "On Route" ? "Assigned · on route" : bus.gps.status}</StatusPill>
          </div>
          <div className="sim-vehicle-strip">
            <span><BusFront size={16} /><strong>{bus.code}</strong></span><span><ReceiptText size={15} />{bus.registration}</span><span><UserRound size={15} />{bus.capacity} seats</span>
          </div>
          <Link className="sim-driver-contact" to="/student/live-journey"><Navigation size={15} />View sample route <ArrowRight size={14} /></Link>
        </Panel>
      </div>

      <div className="sim-dashboard-grid sim-grid-student-main">
        <Panel title="Daily seat check-in" subtitle="Select your assigned bus seat before boarding" action={<Link className="sim-inline-link" to="/student/seats">Full seat plan <ArrowUpRight size={14} /></Link>}>
          <div className="sim-seat-quick">
            <label className="sim-field sim-field-inline"><span>Journey schedule</span><select value={state.selectedScheduleId} onChange={(event) => { actions.setSchedule(event.target.value); setSelectedSeat(8); }} aria-label="Journey schedule">{state.schedules.map((schedule) => <option key={schedule.id} value={schedule.id}>{schedule.label}</option>)}</select></label>
            <SeatOccupancy bus={bus} scheduleId={state.selectedScheduleId} selectedSeat={selectedSeat} onSelectSeat={setSelectedSeat} currentStudentId={currentStudent.id} />
            <div className="sim-seat-actions">
              <button type="button" className="sim-button sim-button-outline" onClick={() => actions.requestReservation(bus.id, state.selectedScheduleId, selectedSeat)}><CalendarDays size={15} />Request advance reservation</button>
              {myOccupiedSeat
                ? <button type="button" className="sim-button sim-button-danger" onClick={() => actions.vacateSeat(bus.id, state.selectedScheduleId, myOccupiedSeat)}>Vacate my seat</button>
                : <button type="button" className="sim-button sim-button-primary" onClick={() => actions.occupySeat(bus.id, state.selectedScheduleId, selectedSeat)}>Occupy my seat</button>}
              <button type="button" className="sim-text-button sim-text-danger" onClick={() => setBoardingModal(true)}><ShieldAlert size={14} />Simulate unregistered boarding</button>
            </div>
          </div>
        </Panel>
        <Panel title="Shuttle route & sample location" subtitle={`${bus.code} · ${state.routes.find((route) => route.id === bus.routeId)?.name || "Campus route"}`} action={<Link className="sim-inline-link" to="/student/live-journey">View sample route <ArrowUpRight size={14} /></Link>}>
          <RouteMap busId={bus.id} height={260} />
        </Panel>
      </div>

      <div className="sim-dashboard-grid sim-grid-student-bottom">
        <Panel title="Recent journey & attendance" subtitle="Your latest scheduled rides" action={<Link className="sim-inline-link" to="/student/journeys">All journeys <ArrowUpRight size={14} /></Link>}>
          <div className="sim-mini-journeys">
            {state.journeys.slice(0, 3).map((journey) => (
              <div className="sim-mini-journey" key={journey.id}><div className={`sim-journey-state ${journey.attendance === "Present" ? "sim-journey-present" : "sim-journey-absent"}`}><i /></div><div><strong>{journey.route}</strong><span>{journey.date} · {journey.pickup}</span></div><StatusPill tone={journey.attendance === "Present" ? "green" : "gray"}>{journey.attendance}</StatusPill></div>
            ))}
          </div>
        </Panel>
        <Panel title="Area transport group" subtitle={`${currentStudent.area || "Pickup area not set"} · ${state.students.filter((student) => student.area === currentStudent.area).length} registered students`} action={<Link className="sim-inline-link" to="/student/chat">Open group <ArrowUpRight size={14} /></Link>}>
          <div className="sim-area-chat-preview"><span className="sim-chat-preview-icon"><MessageCircle size={19} /></span><div><strong>Keep up with your pickup community</strong><span>Route updates, stop notices, and student messages.</span></div><span className="sim-chat-online"><i />Active</span></div>
          <div className="sim-area-chat-message"><span className="sim-chat-message-avatar"><MessageCircle size={14} /></span><p>Read the sample route updates and join your pickup-area conversation.</p><Link to="/student/chat">Open chat</Link></div>
        </Panel>
      </div>

      {boardingModal && <Modal title="Simulate an unregistered passenger" description="This security test will be logged for the assigned driver and transport administration." onClose={() => setBoardingModal(false)} size="small">
        <div className="sim-warning-box"><ShieldAlert size={20} /><div><strong>Unauthorized boarding is always rejected.</strong><p>No seat or passenger count will be changed by this simulation.</p></div></div>
        <div className="sim-modal-actions"><button type="button" className="sim-button sim-button-quiet" onClick={() => setBoardingModal(false)}>Cancel</button><button type="button" className="sim-button sim-button-danger" onClick={() => { actions.unauthorizedAttempt(bus.id, selectedSeat); setBoardingModal(false); }}>Attempt boarding</button></div>
      </Modal>}
    </div>
  );
}

export function StudentSeatsPage() {
  const { state, currentStudent, actions } = useSimulator();
  const bus = state.buses.find((entry) => entry.id === currentStudent?.busId) || null;
  const plan = bus?.seatPlans?.[state.selectedScheduleId] || { occupied: {}, reserved: {}, pending: {} };
  const myOccupied = Object.entries(plan.occupied).find(([, owner]) => owner.studentId === currentStudent.id);
  const myReserved = Object.entries(plan.reserved).find(([, owner]) => owner.studentId === currentStudent.id);
  const myPending = Object.entries(plan.pending).find(([, owner]) => owner.studentId === currentStudent.id);
  const [selectedSeat, setSelectedSeat] = useState(Number(myOccupied?.[0] || myReserved?.[0] || myPending?.[0] || 8));
  const [preferences, setPreferences] = useState({
    area: currentStudent?.area || "",
    pickupPoint: currentStudent?.pickupPoint || "",
    routeId: currentStudent?.routeId || "",
    scheduleId: currentStudent?.scheduleId || "",
  });
  const pickupOptions = pickupPointsByArea[preferences.area] || [];

  useEffect(() => setPreferences({ area: currentStudent?.area || "", pickupPoint: currentStudent?.pickupPoint || "", routeId: currentStudent?.routeId || "", scheduleId: currentStudent?.scheduleId || "" }), [currentStudent]);
  useEffect(() => setSelectedSeat(Number(myOccupied?.[0] || myReserved?.[0] || myPending?.[0] || 8)), [state.selectedScheduleId, myOccupied?.[0], myReserved?.[0], myPending?.[0]]);

  function savePreferences(event) {
    event.preventDefault();
    actions.updateStudent(preferences);
  }

  if (!bus) return <div className="sim-page-stack"><PageHeading eyebrow="STUDENT TRANSPORT" title="Seat & ride preferences" subtitle="Manage your Karachi pickup details and travel days." /><Panel title="Shuttle assignment required"><EmptyState title="No vehicle assigned yet" description="Seat selection becomes available once the transport office assigns your route and shuttle." /></Panel></div>;

  return (
    <div className="sim-page-stack">
      <PageHeading eyebrow="STUDENT TRANSPORT" title="Seat & ride preferences" subtitle="Manage your Karachi pickup details and both advance and daily seat status." />
      <div className="sim-seat-page-grid">
        <Panel title="Interactive 21-seat layout" subtitle={`${bus.code} · ${bus.registration} · ${state.schedules.find((entry) => entry.id === state.selectedScheduleId)?.label}`} className="sim-seat-page-panel">
          <div className="sim-seat-schedule-select"><label className="sim-field"><span>Select your journey day</span><select value={state.selectedScheduleId} onChange={(event) => { actions.setSchedule(event.target.value); setSelectedSeat(8); }}>{state.schedules.map((schedule) => <option key={schedule.id} value={schedule.id}>{schedule.label} · {schedule.time}</option>)}</select></label></div>
          <SeatOccupancy bus={bus} scheduleId={state.selectedScheduleId} selectedSeat={selectedSeat} onSelectSeat={setSelectedSeat} currentStudentId={currentStudent.id} />
          <div className="sim-seat-choice"><div><span className="sim-overline">SELECTED SEAT</span><strong>{String(selectedSeat).padStart(2, "0")}</strong><small>{describeSeat(plan, selectedSeat, currentStudent.id)}</small></div><div className="sim-seat-action-buttons">
            <button type="button" className="sim-button sim-button-outline" onClick={() => actions.requestReservation(bus.id, state.selectedScheduleId, selectedSeat)}><CalendarDays size={15} />Advance reservation</button>
            {myOccupied
              ? <button type="button" className="sim-button sim-button-danger" onClick={() => actions.vacateSeat(bus.id, state.selectedScheduleId, myOccupied[0])}>Vacate my seat</button>
              : <button type="button" className="sim-button sim-button-primary" onClick={() => actions.occupySeat(bus.id, state.selectedScheduleId, selectedSeat)}>Occupy my seat</button>}
          </div></div>
          <div className="sim-seat-explainer"><strong>Two-step seat system</strong><p>Advance reservations require admin approval. Daily physical check-in turns your assigned seat red and shares your student ID with the driver and admin.</p></div>
        </Panel>
        <div className="sim-page-stack">
          <Panel title="Pickup and schedule" subtitle="Choose your residential area, stop, route, and travel days" className="sim-preferences-panel">
            <form className="sim-form-grid" onSubmit={savePreferences}>
              <label className="sim-field sim-field-wide"><span>Residential area</span><select value={preferences.area} onChange={(event) => setPreferences((current) => ({ ...current, area: event.target.value, pickupPoint: (pickupPointsByArea[event.target.value] || [])[0] || "", routeId: routeForArea(event.target.value, state.routes) }))}>{karachiAreas.map((area) => <option key={area}>{area}</option>)}</select></label>
              <label className="sim-field sim-field-wide"><span>Pickup point</span><select value={preferences.pickupPoint} onChange={(event) => setPreferences((current) => ({ ...current, pickupPoint: event.target.value }))}>{pickupOptions.map((point) => <option key={point}>{point}</option>)}</select></label>
              <label className="sim-field sim-field-wide"><span>Preferred route</span><select value={preferences.routeId} onChange={(event) => setPreferences((current) => ({ ...current, routeId: event.target.value }))}>{state.routes.map((route) => <option key={route.id} value={route.id}>{route.name} · {route.area}</option>)}</select></label>
              <label className="sim-field sim-field-wide"><span>Transport schedule</span><select value={preferences.scheduleId} onChange={(event) => setPreferences((current) => ({ ...current, scheduleId: event.target.value }))}>{state.schedules.map((schedule) => <option key={schedule.id} value={schedule.id}>{schedule.label}</option>)}</select></label>
              <div className="sim-form-actions sim-field-wide"><button className="sim-button sim-button-primary" type="submit">Save commute preferences <ArrowRight size={15} /></button></div>
            </form>
          </Panel>
          <Panel title="Assigned transport" subtitle="Your current approved assignment">
            <div className="sim-assignment-box"><span><BusFront size={18} /></span><div><strong>{bus.code} · {bus.registration}</strong><small>{state.routes.find((route) => route.id === currentStudent.routeId)?.name} · {bus.capacity} seats</small></div><StatusPill>Assigned</StatusPill></div>
            <p className="sim-subtle-note">Changes to your route or schedule apply to future journeys. Existing seat allocations remain schedule-specific.</p>
          </Panel>
        </div>
      </div>
    </div>
  );
}

export function StudentJourneysPage() {
  const { state, currentStudent } = useSimulator();
  const attendance = useMemo(() => state.journeys.filter((journey) => journey.attendance === "Present").length, [state.journeys]);
  const bus = state.buses.find((entry) => entry.id === currentStudent?.busId) || null;
  return (
    <div className="sim-page-stack">
      <PageHeading eyebrow="STUDENT SERVICES" title="Journey history" subtitle="Review sample scheduled rides and see your shuttle’s predefined Karachi route position." action={<Link className="sim-button sim-button-primary" to="/student/live-journey"><Navigation size={15} />View sample route</Link>} />
      <div className="sim-metric-grid sim-metric-grid-three">
        <MetricCard label="Journeys recorded" value={state.journeys.length} note="Recent schedule history" icon={BusFront} tone="blue" />
        <MetricCard label="Attendance" value={`${Math.round((attendance / Math.max(state.journeys.length, 1)) * 100)}%`} note={`${attendance} attended journeys`} icon={CheckCircle2} tone="green" />
        <MetricCard label="Current route" value={bus?.code || "Unassigned"} note={bus ? state.routes.find((route) => route.id === bus.routeId)?.name || "Campus shuttle" : "Awaiting transport assignment"} icon={BusFront} tone="orange" />
      </div>
      <Panel title="Journey history & boarding attendance" subtitle="Your IoBM shuttle check-in record">
        <div className="sim-table-scroll"><table className="sim-table"><thead><tr><th>JOURNEY</th><th>DATE</th><th>PICKUP</th><th>ARRIVAL</th><th>ATTENDANCE</th><th>FARE</th></tr></thead><tbody>
          {state.journeys.map((journey) => <tr key={journey.id}><td><strong>{journey.route}</strong><small>{journey.id}</small></td><td>{journey.date}</td><td>{journey.pickup}</td><td>{journey.arrival}</td><td><StatusPill tone={journey.attendance === "Present" ? "green" : "gray"}>{journey.attendance}</StatusPill></td><td>Rs. {journey.fare.toLocaleString("en-PK")}</td></tr>)}
        </tbody></table></div>
      </Panel>
    </div>
  );
}

export function StudentPaymentPage() {
  const { state, currentStudent, refreshTransport } = useSimulator();
  const payments = state.payments
    .filter((payment) => payment.studentId === currentStudent.id && payment.semester === ACTIVE_TRANSPORT_SEMESTER);
  const activePayment = payments[0];
  const approved = hasApprovedSemesterPayment(state.payments, currentStudent.id);
  const canSubmit = !approved && activePayment?.status !== "Pending";
  const paymentNotice = state.notifications.find((notice) =>
    notice.category === "Payment" && notice.studentId === currentStudent.id,
  );
  const [form, setForm] = useState({
    payerName: currentStudent.name,
    reference: "",
    paymentDate: new Date().toISOString().slice(0, 10),
    amount: String(SEMESTER_TRANSPORT_FEE),
    method: "Bank transfer",
    receiptName: "",
    receiptDataUrl: "",
  });
  const [error, setError] = useState("");

  function chooseReceipt(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!(file.type.startsWith("image/") || file.type === "application/pdf")) {
      setError("Choose a receipt image or PDF file.");
      event.target.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Receipt files must be 2 MB or smaller.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((current) => ({ ...current, receiptName: file.name, receiptDataUrl: String(reader.result || "") }));
      setError("");
    };
    reader.onerror = () => setError("The receipt could not be read. Choose the file again.");
    reader.readAsDataURL(file);
  }

  async function submitReceipt(event) {
    event.preventDefault();
    setError("");
    try {
      await apiRequest("/student/payments", {
        method: "POST",
        body: JSON.stringify({ ...form, amount: Number(form.amount), semester: ACTIVE_TRANSPORT_SEMESTER }),
      });
      await refreshTransport();
      setForm((current) => ({ ...current, reference: "", receiptName: "", receiptDataUrl: "" }));
    } catch (requestError) {
      setError(requestError.message);
      return;
    }
  }

  return (
    <div className="sim-page-stack">
      <PageHeading eyebrow="SEMESTER TRANSPORT PAYMENT" title="Payment status" subtitle="Submit your semester receipt for manual verification by the IoBM transport administration." />
      <Panel title={`${ACTIVE_TRANSPORT_SEMESTER} semester fee`} subtitle="Transport access is enabled only after manual admin approval. No bank verification is automated.">
        <div className={`sim-payment-status-banner ${approved ? "sim-payment-status-approved" : activePayment?.status === "Pending" ? "sim-payment-status-pending" : "sim-payment-status-unpaid"}`}>
          <span>{approved ? <ShieldCheck size={23} /> : <CreditCard size={22} />}</span>
          <div><strong>{approved ? "Payment approved" : activePayment?.status === "Pending" ? "Receipt awaiting review" : activePayment?.status === "Rejected" ? "Payment receipt rejected" : "Semester payment not submitted"}</strong><p>{approved ? "Your semester transport services are unlocked." : activePayment?.status === "Pending" ? "Your receipt is in the admin verification queue. Transport features remain locked until approval." : activePayment?.status === "Rejected" ? `Reason: ${activePayment.rejectionReason || "Please contact the transport desk."} Submit a corrected receipt to try again.` : "Submit your bank or mobile-wallet receipt to request access to seats, group chats, and journey tracking."}</p></div>
          <strong className="sim-payment-fee">Rs. {SEMESTER_TRANSPORT_FEE.toLocaleString("en-PK")}</strong>
        </div>
        {activePayment && <div className="sim-payment-last-submission"><span>Last submission · {activePayment.reference}</span><StatusPill tone={activePayment.status === "Approved" ? "green" : activePayment.status === "Rejected" ? "red" : "orange"}>{activePayment.status}</StatusPill></div>}
      </Panel>
      {paymentNotice && <div className="sim-payment-notice" role="status"><strong>{paymentNotice.title}</strong><span>{paymentNotice.body}</span><small>{paymentNotice.createdAt}</small></div>}
      {canSubmit && (
        <Panel title={activePayment?.status === "Rejected" ? "Submit a corrected receipt" : "Submit payment receipt"} subtitle={`Provide the exact payment details and attach an image or PDF. The reference is checked against all receipts in this simulator.`}>
          <form className="sim-form-grid" onSubmit={submitReceipt}>
            <label className="sim-field"><span>Payer/account title</span><input value={form.payerName} onChange={(event) => setForm({ ...form, payerName: event.target.value })} autoComplete="name" required /></label>
            <label className="sim-field"><span>Transaction/reference ID</span><input value={form.reference} onChange={(event) => setForm({ ...form, reference: event.target.value })} placeholder="e.g. HBL-SEM-123456" required /></label>
            <label className="sim-field"><span>Payment date</span><input type="date" value={form.paymentDate} onChange={(event) => setForm({ ...form, paymentDate: event.target.value })} required /></label>
            <label className="sim-field"><span>Amount paid (PKR)</span><input type="number" min="1" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} required /></label>
            <label className="sim-field"><span>Bank/payment method</span><select value={form.method} onChange={(event) => setForm({ ...form, method: event.target.value })}><option>Bank transfer</option><option>HBL Bank Transfer</option><option>MCB Bank Transfer</option><option>UBL Bank Transfer</option><option>Easypaisa</option><option>JazzCash</option><option>Cash at transport office</option></select></label>
            <label className="sim-field"><span>Receipt image or PDF</span><input type="file" accept="image/*,application/pdf,.pdf" onChange={chooseReceipt} required /><small>{form.receiptName || "Select a receipt file (2 MB maximum)"}</small></label>
            {error && <p className="sim-auth-message sim-auth-error sim-field-wide" role="alert">{error}</p>}
            <div className="sim-form-actions sim-field-wide"><button className="sim-button sim-button-primary" type="submit"><ReceiptText size={15} />Submit for admin review</button></div>
          </form>
        </Panel>
      )}
      {!canSubmit && !approved && <Panel title="Your receipt" subtitle="Submitted details are read-only while verification is pending."><div className="sim-payment-details-grid"><Detail label="Payer/account title" value={activePayment?.payerName || "—"} /><Detail label="Transaction/reference ID" value={activePayment?.reference || "—"} /><Detail label="Amount paid" value={`Rs. ${Number(activePayment?.amount || 0).toLocaleString("en-PK")}`} /><Detail label="Payment date" value={activePayment?.paymentDate || "—"} /></div></Panel>}
      {approved && <div className="sim-payment-unlock"><ShieldCheck size={18} /><span>Your approved payment unlocks student transport services.</span><Link className="sim-button sim-button-primary" to="/student">Go to student dashboard <ArrowRight size={15} /></Link></div>}
    </div>
  );
}

export function LiveJourneyPage({ role = "student" }) {
  const { state, currentStudent } = useSimulator();
  const { user } = useAuth();
  const bus = role === "student"
    ? state.buses.find((entry) => entry.id === currentStudent?.busId) || null
    : state.buses.find((entry) => entry.driverId === user?.driverId) || state.buses[0];
  if (!bus) return <div className="sim-page-stack"><PageHeading eyebrow="CAMPUS ROUTE DEMO" title="Demo journey map" subtitle="Your assigned shuttle will appear here when the transport office has configured your service." /><Panel title="No assigned vehicle"><EmptyState title="No shuttle assigned yet" description="A sample route position appears after a bus and route are assigned to your transport account." /></Panel></div>;
  const route = state.routes.find((entry) => entry.id === bus.routeId);
  return (
    <div className="sim-page-stack">
      <PageHeading eyebrow="CAMPUS ROUTE DEMO" title="Sample journey map" subtitle={`${bus.code} · ${route?.name || "Karachi campus route"} · This fixed sample position does not use live GPS.`} action={<Link className="sim-button sim-button-outline" to={`/${role}`}><ArrowRight size={15} />Back to dashboard</Link>} />
      <div className="sim-map-warning" role="note"><ShieldAlert size={17} /><span>Sample locations and arrival estimates are preloaded for the demonstration. No tracking service is required.</span></div>
      <Panel title="Karachi route & sample bus position" subtitle={`${route?.area || "Karachi"} · Pickup stops and destination`}>
        <RouteMap busId={bus.id} height={520} showControls />
      </Panel>
    </div>
  );
}

export function StudentChatPage() {
  return <div className="sim-page-stack"><PageHeading eyebrow="AREA-WISE GROUP CHAT" title="Your pickup community" subtitle="Read and send saved messages with your registered Karachi pickup area." /><Panel className="sim-chat-panel"><ChatRoom /></Panel></div>;
}

export function describeSeat(plan, seatNumber, studentId) {
  const key = String(seatNumber);
  if (plan.occupied[key]) return plan.occupied[key].studentId === studentId ? "Occupied by you" : `Occupied by ${plan.occupied[key].name}`;
  if (plan.reserved[key]) return plan.reserved[key].studentId === studentId ? "Reserved for you" : `Reserved by ${plan.reserved[key].name}`;
  if (plan.pending[key]) return plan.pending[key].studentId === studentId ? "Awaiting admin approval" : "Reservation pending";
  return "Available to request";
}

function routeForArea(area, routes) {
  const routeArea = area === "Johar" ? "Gulistan-e-Jauhar" : area;
  return routes.find((route) => route.area === routeArea)?.id || routes[0]?.id || "";
}

function Detail({ label, value }) {
  return <div className="sim-detail"><span>{label}</span><strong>{value}</strong></div>;
}

function ArmchairIcon(props) {
  return <span {...props} className="sim-seat-metric-icon">▤</span>;
}
