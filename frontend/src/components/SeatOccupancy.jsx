import { useMemo } from "react";
import { Armchair, BusFront, DoorOpen } from "lucide-react";

export default function SeatOccupancy({
  bus,
  scheduleId,
  selectedSeat,
  onSelectSeat,
  currentStudentId,
  interactive = true,
}) {
  const plan = bus.seatPlans[scheduleId] || { occupied: {}, reserved: {}, pending: {} };
  const seats = useMemo(() => Array.from({ length: bus.capacity }, (_, index) => index + 1), [bus.capacity]);
  const seatRows = [];
  for (let index = 1; index < seats.length; index += 4) seatRows.push(seats.slice(index, index + 4));
  const occupiedCount = Object.keys(plan.occupied).length;
  const reservedCount = Object.keys(plan.reserved).length;
  const pendingCount = Object.keys(plan.pending).length;
  const availableCount = Math.max(0, bus.capacity - occupiedCount - reservedCount - pendingCount);

  return (
    <div className="seat-simulator">
      <div className="seat-simulator-heading">
        <div>
          <span className="sim-overline">SEATING PLAN · {bus.code}</span>
          <h3>{bus.capacity}-seat shuttle</h3>
        </div>
        <span className="sim-tag sim-tag-demo">DEMO SEAT DATA</span>
      </div>
      <div className="seat-count-grid">
        <SeatCount label="Capacity" value={bus.capacity} tone="capacity" />
        <SeatCount label="Occupied" value={occupiedCount} tone="occupied" />
        <SeatCount label="Reserved" value={reservedCount} tone="reserved" />
        <SeatCount label="Available" value={availableCount} tone="available" />
      </div>
      <div className="bus-layout-wrap">
        <div className="bus-layout">
          <div className="bus-front-label"><span>FRONT</span><DoorOpen size={15} /><span>ENTRY</span></div>
          <div className="bus-driver-row">
            <div className="driver-cabin"><BusFront size={17} /><span>DRIVER</span></div>
            <span className="bus-aisle-label">AISLE</span>
            <SeatButton seat={seats[0]} plan={plan} currentStudentId={currentStudentId} selectedSeat={selectedSeat} onSelectSeat={onSelectSeat} interactive={interactive} />
          </div>
          {seatRows.map((row, rowIndex) => (
            <div className="bus-seat-row" key={`row-${rowIndex}`}>
              {row.map((seat) => (
                <SeatButton key={seat} seat={seat} plan={plan} currentStudentId={currentStudentId} selectedSeat={selectedSeat} onSelectSeat={onSelectSeat} interactive={interactive} />
              ))}
              {row.length < 4 && Array.from({ length: 4 - row.length }, (_, index) => <span className="empty-seat" key={`empty-${index}`} />)}
            </div>
          ))}
          <div className="bus-rear-label">REAR</div>
        </div>
      </div>
      <div className="seat-legend">
        <LegendDot tone="available" label="Available" />
        <LegendDot tone="reserved" label="Reserved" />
        <LegendDot tone="occupied" label="Physically occupied" />
        <LegendDot tone="pending" label="Pending approval" />
      </div>
      <p className="seat-privacy-note">Seat identities are visible to the student, assigned driver, and transport administration.</p>
    </div>
  );
}

function SeatButton({ seat, plan, currentStudentId, selectedSeat, onSelectSeat, interactive }) {
  if (!seat) return <span className="empty-seat" aria-hidden="true" />;
  const key = String(seat);
  const occupant = plan.occupied[key];
  const reservation = plan.reserved[key];
  const pending = plan.pending[key];
  const status = occupant ? "occupied" : reservation ? "reserved" : pending ? "pending" : "available";
  const owner = occupant || reservation || pending;
  const isMine = owner?.studentId === currentStudentId;
  const disabled = !interactive || (owner && !isMine);
  const title = owner ? `${status}: ${owner.name}${isMine ? " (you)" : ""}` : `Seat ${seat}: available`;

  return (
    <button
      type="button"
      className={`seat-button seat-${status}${selectedSeat === seat ? " seat-selected" : ""}${isMine ? " seat-mine" : ""}`}
      onClick={() => onSelectSeat?.(seat)}
      disabled={disabled}
      title={title}
      aria-label={`Seat ${seat}, ${title}`}
    >
      <Armchair size={17} strokeWidth={2} />
      <strong>{String(seat).padStart(2, "0")}</strong>
      {owner && <span className="seat-owner">{isMine ? "YOU" : owner.name.split(" ")[0]}</span>}
    </button>
  );
}

function SeatCount({ label, value, tone }) {
  return <div className={`seat-count seat-count-${tone}`}><strong>{value}</strong><span>{label}</span></div>;
}

function LegendDot({ tone, label }) {
  return <span className="seat-legend-item"><i className={`seat-legend-dot seat-legend-${tone}`} />{label}</span>;
}
