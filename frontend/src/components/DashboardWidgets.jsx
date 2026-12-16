import {
  ArrowDownRight,
  ArrowUpRight,
  MoreHorizontal,
} from "lucide-react";

export function StatCard({ label, value, detail, trend, icon: Icon, tone = "blue" }) {
  const positive = trend?.startsWith("+");
  return (
    <article className="stat-card">
      <div className={`stat-icon stat-icon-${tone}`}><Icon size={19} /></div>
      <button className="icon-button stat-more" aria-label={`More options for ${label}`}>
        <MoreHorizontal size={19} />
      </button>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-foot">
        {trend && (
          <span className={`stat-trend${positive ? " trend-positive" : " trend-negative"}`}>
            {positive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {trend}
          </span>
        )}
        <span>{detail}</span>
      </div>
    </article>
  );
}

export function PanelHeading({ title, subtitle, action }) {
  return (
    <div className="panel-heading">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function TextAction({ children = "View all" }) {
  return <button className="text-action">{children}<ArrowUpRight size={15} /></button>;
}

export function StatusPill({ children, tone = "green" }) {
  return <span className={`status-pill status-${tone}`}><span />{children}</span>;
}

export function SectionLabel({ children, trailing }) {
  return (
    <div className="section-label">
      <span>{children}</span>
      {trailing}
    </div>
  );
}
