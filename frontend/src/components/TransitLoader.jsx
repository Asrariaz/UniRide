import { BusFront } from "lucide-react";

export default function TransitLoader({ label = "Getting your ride ready…" }) {
  return (
    <div className="sim-auth-loading" role="status">
      <span className="sim-transit-loader"><i><BusFront size={20} /></i></span>
      <span>{label}</span>
    </div>
  );
}
