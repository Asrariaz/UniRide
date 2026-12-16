import { useEffect, useMemo, useState } from "react";
import { Bell, Check, CheckCheck, MessageCircle, Send, ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { useSimulator } from "../context/SimulatorContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest } from "../lib/api.js";

export function Avatar({ name, photo, size = "normal" }) {
  const initials = (name || "?").split(" ").map((part) => part[0]).join("").slice(0, 2);
  return (
    <span className={`sim-avatar sim-avatar-${size}`}>
      {photo ? <img src={photo} alt={name} onError={(event) => { event.currentTarget.style.display = "none"; }} /> : initials}
      {photo && <span className="sim-avatar-fallback">{initials}</span>}
    </span>
  );
}

export function StatusPill({ children, tone = "green" }) {
  return <span className={`sim-status sim-status-${tone}`}><i />{children}</span>;
}

export function MetricCard({ label, value, note, icon: Icon, tone = "blue" }) {
  return (
    <article className="sim-metric-card">
      <div className={`sim-metric-icon sim-metric-${tone}`}><Icon size={18} /></div>
      <div className="sim-metric-label">{label}</div>
      <strong>{value}</strong>
      {note && <span>{note}</span>}
    </article>
  );
}

export function Panel({ title, subtitle, action, className = "", children }) {
  return (
    <section className={`sim-panel ${className}`}>
      {(title || action) && (
        <header className="sim-panel-header">
          <div>{title && <h2>{title}</h2>}{subtitle && <p>{subtitle}</p>}</div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function PageHeading({ eyebrow, title, subtitle, action }) {
  return (
    <div className="sim-page-heading">
      <div><div className="sim-eyebrow">{eyebrow}</div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      {action}
    </div>
  );
}

export function EmptyState({ icon: Icon = MessageCircle, title, description }) {
  return <div className="sim-empty-state"><span><Icon size={22} /></span><strong>{title}</strong><p>{description}</p></div>;
}

export function NotificationPopover({ role, studentId, onClose }) {
  const { state, actions } = useSimulator();
  const notifications = useMemo(() => state.notifications.filter((entry) =>
    entry.roles.includes(role) && (role !== "student" || !entry.studentId || entry.studentId === studentId),
  ), [state.notifications, role, studentId]);
  const unread = notifications.filter((entry) => !entry.read).length;
  return (
    <>
      <button className="sim-popover-scrim" aria-label="Close notifications" onClick={onClose} />
      <aside className="sim-notification-popover" aria-label="Notifications">
        <div className="sim-popover-heading">
          <div><h3>Notifications</h3><span>{unread} unread updates</span></div>
          <button className="sim-text-button" type="button" onClick={() => actions.markAllNotifications(role, studentId)}><CheckCheck size={14} />Mark all read</button>
        </div>
        <div className="sim-popover-list">
          {notifications.slice(0, 5).map((notice) => (
            <button key={notice.id} className={`sim-notice-row${notice.read ? "" : " sim-notice-unread"}`} type="button" onClick={() => actions.markNotification(notice.id)}>
              <span className={`sim-notice-icon sim-notice-${notice.category.toLowerCase()}`}><Bell size={15} /></span>
              <span className="sim-notice-copy"><strong>{notice.title}</strong><span>{notice.body}</span><small>{notice.createdAt}</small></span>
              {!notice.read && <i className="sim-unread-dot" />}
            </button>
          ))}
          {notifications.length === 0 && <p className="sim-popover-empty">No notifications yet.</p>}
        </div>
        <Link className="sim-popover-footer" to={`/${role}/notifications`} onClick={onClose}>Open notification centre <span>→</span></Link>
      </aside>
    </>
  );
}

export function ToastHost({ toasts }) {
  return (
    <div className="sim-toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`sim-toast sim-toast-${toast.tone}`}><Check size={16} /><span>{toast.message}</span></div>
      ))}
    </div>
  );
}

export function ChatRoom({ allowAllAreas = false }) {
  const { state, currentStudent } = useSimulator();
  const { user } = useAuth();
  const areas = allowAllAreas
    ? [...new Set(state.students.map((student) => student.area).filter(Boolean))]
    : [currentStudent?.area].filter(Boolean);
  const [selectedArea, setSelectedArea] = useState(areas[0] || "");
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const activeArea = areas.includes(selectedArea) ? selectedArea : areas[0] || "";
  const group = activeArea ? {
    area: activeArea,
    name: `${activeArea} · IoBM Transport`,
    memberCount: state.students.filter((student) => student.area === activeArea).length,
  } : null;

  useEffect(() => {
    if (!activeArea || !user) return undefined;
    let active = true;
    setMessages([]);
    setError("");
    setLoading(true);

    apiRequest(`/chat/${encodeURIComponent(activeArea)}`)
      .then(({ messages: history }) => {
        if (active) setMessages(history);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeArea, user?.id]);

  async function sendMessage(event) {
    event.preventDefault();
    if (!draft.trim() || !group || sending) return;
    const text = draft.trim();
    setError("");
    setSending(true);
    try {
      const { message } = await apiRequest(`/chat/${encodeURIComponent(group.area)}`, {
        method: "POST",
        body: JSON.stringify({ text }),
      });
      setMessages((current) => current.some((entry) => entry.id === message.id) ? current : [...current, message]);
      setDraft("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="sim-chat-layout">
      <aside className="sim-chat-groups">
        <div className="sim-chat-group-heading"><span>TRANSPORT GROUPS</span><span>{areas.length}</span></div>
        {areas.map((area) => <button key={area} type="button" className={`sim-chat-group${area === activeArea ? " sim-chat-group-active" : ""}`} onClick={() => setSelectedArea(area)}>
          <span className="sim-chat-group-avatar">{area.slice(0, 1)}</span>
          <span><strong>{area}</strong><small>{state.students.filter((student) => student.area === area).length} registered students</small></span>
        </button>)}
        {!allowAllAreas && currentStudent?.area && <div className="sim-chat-access"><ShieldAlert size={14} />You can access your registered pickup area group only.</div>}
      </aside>
      {group ? (
        <section className="sim-chat-main">
          <header className="sim-chat-header">
            <span className="sim-chat-large-avatar">{group.area.slice(0, 1)}</span>
            <div><h2>{group.name}</h2><p>{group.memberCount} registered students</p></div>
            <span className="sim-tag sim-tag-demo"><i />Saved demo chat</span>
          </header>
          <div className="sim-chat-messages">
            {loading && <div className="sim-chat-date">LOADING MESSAGES</div>}
            {!loading && messages.length === 0 && <div className="sim-chat-date">{error ? "CHAT UNAVAILABLE" : "NO MESSAGES YET"}</div>}
            {messages.map((message) => {
              const mine = message.senderId === user?.id;
              return (
              <div className={`sim-chat-message${mine ? " sim-chat-message-mine" : ""}`} key={message.id}>
                {!mine && <span className="sim-chat-message-avatar">{message.senderName?.split(" ").map((part) => part[0]).join("").slice(0, 2)}</span>}
                <div className="sim-chat-bubble-wrap">
                  {!mine && <strong>{message.senderName}</strong>}
                  <div className="sim-chat-bubble">{message.text}</div>
                  <time>{new Intl.DateTimeFormat("en-PK", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" }).format(new Date(message.createdAt))}</time>
                </div>
              </div>
              );
            })}
          </div>
          {error && <p className="sim-auth-message sim-auth-error" role="alert">{error}</p>}
          <form className="sim-chat-compose" onSubmit={sendMessage}>
            <input aria-label="Message" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={`Message ${group.area} group…`} maxLength={500} />
            <button type="submit" className="sim-button sim-button-primary" disabled={!draft.trim() || sending}><Send size={15} />{sending ? "Saving…" : "Send"}</button>
          </form>
        </section>
      ) : <EmptyState title="No transport groups yet" description="Student pickup groups appear here once real student accounts have an assigned pickup area." />}
    </div>
  );
}
