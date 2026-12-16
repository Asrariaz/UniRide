import { useMemo, useState } from "react";
import { Bell, CheckCheck, Filter, Search, ShieldAlert } from "lucide-react";
import { useSimulator } from "../context/SimulatorContext.jsx";
import { EmptyState, PageHeading, Panel } from "../components/TransportComponents.jsx";

export default function NotificationsPage({ role }) {
  const { state, actions, currentStudent } = useSimulator();
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const notifications = state.notifications.filter((entry) =>
    entry.roles.includes(role) && (role !== "student" || !entry.studentId || entry.studentId === currentStudent.id),
  );
  const unreadCount = notifications.filter((entry) => !entry.read).length;
  const categories = ["All", ...new Set(notifications.map((entry) => entry.category))];
  const filtered = useMemo(() => notifications.filter((entry) => {
    const matchesFilter = filter === "All" || (filter === "Unread" ? !entry.read : entry.category === filter);
    const matchesQuery = `${entry.title} ${entry.body}`.toLowerCase().includes(query.toLowerCase());
    return matchesFilter && matchesQuery;
  }), [notifications, filter, query]);

  return (
    <div className="sim-page-stack">
      <PageHeading eyebrow="ALERTS & UPDATES" title="Notification centre" subtitle="Bus, seat, payment, schedule, and safety updates relevant to this role." action={unreadCount > 0 && <button className="sim-button sim-button-outline" onClick={() => actions.markAllNotifications(role, currentStudent.id)}><CheckCheck size={15} />Mark all as read</button>} />
      <div className="sim-notification-stats"><div><Bell size={17} /><strong>{notifications.length}</strong><span>Total updates</span></div><div><span className="sim-notice-dot" /><strong>{unreadCount}</strong><span>Unread</span></div><div><ShieldAlert size={17} /><strong>{notifications.filter((entry) => entry.category === "Security").length}</strong><span>Security alerts</span></div></div>
      <Panel title="Recent updates" subtitle={`${filtered.length} notification${filtered.length === 1 ? "" : "s"} shown`}>
        <div className="sim-notification-toolbar">
          <div className="sim-notification-filters"><Filter size={15} />{["All", "Unread", ...categories.filter((category) => category !== "All")].map((category) => <button key={category} type="button" className={filter === category ? "sim-filter-active" : ""} onClick={() => setFilter(category)}>{category}{category === "Unread" && unreadCount > 0 && <b>{unreadCount}</b>}</button>)}</div>
          <label className="sim-table-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search notifications" /></label>
        </div>
        <div className="sim-notification-list">
          {filtered.map((notice) => (
            <article key={notice.id} className={`sim-notification-card${notice.read ? "" : " sim-notification-card-unread"}`}>
              <span className={`sim-notice-icon sim-notice-${notice.category.toLowerCase()}`}>{notice.category === "Security" ? <ShieldAlert size={17} /> : <Bell size={17} />}</span>
              <div className="sim-notification-card-copy"><div><strong>{notice.title}</strong><span className="sim-category-tag">{notice.category}</span></div><p>{notice.body}</p><small>{notice.createdAt}</small></div>
              <button type="button" className="sim-notification-read-action" onClick={() => notice.read ? actions.markUnreadNotification(notice.id) : actions.markNotification(notice.id)}>{notice.read ? "Mark unread" : "Mark read"}</button>
              {!notice.read && <i className="sim-unread-dot" />}
            </article>
          ))}
          {filtered.length === 0 && <EmptyState title="No notifications match" description="Try another category or search term." />}
        </div>
      </Panel>
    </div>
  );
}
