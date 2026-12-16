import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Bell,
  BusFront,
  CalendarDays,
  CircleHelp,
  ClipboardList,
  CreditCard,
  Home,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  Navigation,
  Search,
  Settings2,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useSimulator } from "../context/SimulatorContext.jsx";
import { hasApprovedSemesterPayment } from "../data/semesterPayments.js";
import { useAuth } from "../context/AuthContext.jsx";
import { Avatar, NotificationPopover, ToastHost } from "./TransportComponents.jsx";
import Modal from "./Modal.jsx";

const navigation = {
  student: [
    { label: "Overview", to: "/student", icon: Home },
    { label: "Seat & rides", to: "/student/seats", icon: BusFront },
    { label: "Journey history", to: "/student/journeys", icon: ClipboardList },
    { label: "Sample route", to: "/student/live-journey", icon: Navigation },
    { label: "Area group chat", to: "/student/chat", icon: MessageCircle },
    { label: "Semester payment", to: "/student/payment", icon: CreditCard },
    { label: "Notifications", to: "/student/notifications", icon: Bell },
  ],
  driver: [
    { label: "Overview", to: "/driver", icon: Home },
    { label: "Sample route", to: "/driver/live-journey", icon: Navigation },
    { label: "Passengers", to: "/driver/passengers", icon: Users },
    { label: "Attendance", to: "/driver/attendance", icon: ClipboardList },
    { label: "Notifications", to: "/driver/notifications", icon: Bell },
  ],
  admin: [
    { label: "Operations", to: "/admin", icon: Home },
    { label: "Accounts", to: "/admin/accounts", icon: ShieldAlert },
    { label: "Students", to: "/admin/students", icon: Users },
    { label: "Drivers", to: "/admin/drivers", icon: Users },
    { label: "Fleet & seats", to: "/admin/fleet", icon: BusFront },
    { label: "Routes & stops", to: "/admin/routes", icon: MapPin },
    { label: "Schedules", to: "/admin/schedules", icon: CalendarDays },
    { label: "Payments", to: "/admin/payments", icon: CreditCard },
    { label: "Area group chats", to: "/admin/chats", icon: MessageCircle },
    { label: "Alerts & capacity", to: "/admin/alerts", icon: ShieldAlert },
    { label: "Analytics", to: "/admin/analytics", icon: ClipboardList },
    { label: "Notifications", to: "/admin/notifications", icon: Bell },
  ],
};

const roleTitles = { student: "Student", driver: "Driver", admin: "Transport admin" };

export default function DashboardLayout({ role }) {
  const { state, currentStudent, toastQueue, actions, dataError } = useSimulator();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [search, setSearch] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const paymentApproved = role !== "student" || hasApprovedSemesterPayment(state.payments, currentStudent.id);
  const paymentLocked = role === "student" && !paymentApproved;
  const links = paymentLocked
    ? navigation.student.filter((item) => item.to === "/student/payment")
    : navigation[role];
  const mobilePaths = {
    student: ["/student", "/student/seats", "/student/live-journey", "/student/chat"],
    driver: ["/driver", "/driver/live-journey", "/driver/passengers", "/driver/attendance"],
    admin: ["/admin", "/admin/accounts", "/admin/fleet", "/admin/payments"],
  };
  const mobileLinks = paymentLocked
    ? links
    : mobilePaths[role].map((path) => links.find((item) => item.to === path)).filter(Boolean);
  const notifications = state.notifications.filter((entry) =>
    entry.roles.includes(role) && (role !== "student" || !entry.studentId || entry.studentId === currentStudent.id),
  );
  const unreadCount = notifications.filter((entry) => !entry.read).length;
  const assignedBus = state.buses.find((bus) => role === "driver"
    ? bus.driverId === user?.driverId
    : bus.id === state.selectedBusId);
  const driver = state.drivers.find((entry) => entry.id === (role === "driver" ? user?.driverId : assignedBus?.driverId));
  const profile = role === "student"
    ? { name: currentStudent?.name || user?.name || "Student", sub: currentStudent?.id || user?.email, photo: null }
    : role === "driver"
      ? { name: driver?.name || user?.name || "Driver", sub: driver?.phone || user?.driverId || "Driver account", photo: driver?.photo }
      : { name: user?.name || "Transport administrator", sub: "Transport administrator", photo: null };
  const results = useMemo(() => {
    if (paymentLocked) return [];
    if (!search.trim()) return [];
    return links.filter((item) => item.label.toLowerCase().includes(search.trim().toLowerCase())).slice(0, 5);
  }, [links, search, paymentLocked]);

  function chooseSearchResult(to) {
    navigate(to);
    setSearch("");
  }

  function submitSearch(event) {
    event.preventDefault();
    if (results[0]) chooseSearchResult(results[0].to);
  }

  return (
    <div className="sim-app-shell">
      {sidebarOpen && <button className="sim-sidebar-backdrop" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sim-sidebar${sidebarOpen ? " sim-sidebar-open" : ""}`}>
        <div className="sim-brand-row">
          <Link className="sim-brand" to={`/${role}`} onClick={() => setSidebarOpen(false)}>
            <span className="sim-brand-mark"><BusFront size={21} /></span>
            <span>Uni<span>Ride</span></span>
          </Link>
          <button type="button" className="sim-icon-button sim-sidebar-close" aria-label="Close navigation" onClick={() => setSidebarOpen(false)}><X size={18} /></button>
        </div>
        <div className="sim-campus-label"><i /> INSTITUTE OF BUSINESS MANAGEMENT</div>
        <div className="sim-role-card">
          <div className="sim-role-avatar">{roleTitles[role].slice(0, 1)}</div>
          <div><span>{roleTitles[role]} workspace</span><small>IoBM · Karachi</small></div>
          <span className="sim-role-chevron">⌄</span>
        </div>
        <div className="sim-nav-heading">{paymentLocked ? "PAYMENT ACCESS" : "MAIN MENU"}</div>
        <nav className="sim-sidebar-nav" aria-label="Main navigation">
          {links.map(({ label, to, icon: Icon }) => {
            const active = location.pathname === to || (to !== `/${role}` && location.pathname.startsWith(`${to}/`));
            const unread = label === "Notifications" && unreadCount > 0;
            return (
              <Link
                key={to}
                to={to}
                onClick={() => setSidebarOpen(false)}
                className={`sim-nav-link${active ? " sim-nav-active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={17} />
                <span>{label}</span>
                {unread && <span className="sim-nav-count">{unreadCount}</span>}
                {active && <i className="sim-nav-active-mark" />}
              </Link>
            );
          })}
        </nav>
        <div className="sim-sidebar-bottom">
          {!paymentLocked && <div className="sim-demo-card"><span className="sim-demo-icon"><CircleHelp size={17} /></span><div><strong>Need transport help?</strong><small>Contact the IoBM desk</small></div><button type="button" aria-label="Contact transport desk" onClick={() => setSupportOpen(true)}><ArrowUpRight size={15} /></button></div>}
          <div className="sim-account-row"><Avatar name={profile.name} photo={profile.photo} /><div><strong>{profile.name}</strong><small>{roleTitles[role]}</small></div><Settings2 size={16} /></div>
        </div>
      </aside>

      <nav className="sim-mobile-nav" aria-label="Quick navigation">
        {mobileLinks.map(({ label, to, icon: Icon }) => {
          const active = location.pathname === to || (to !== `/${role}` && location.pathname.startsWith(`${to}/`));
          return (
            <Link key={to} to={to} className={active ? "sim-mobile-nav-link sim-mobile-nav-active" : "sim-mobile-nav-link"} aria-current={active ? "page" : undefined}>
              <Icon size={19} strokeWidth={active ? 2.5 : 2} />
              <span>{label === "Overview" || label === "Operations" ? "Home" : label.replace("Journey history", "History").replace("Seat & rides", "Seats").replace("Sample route", "Route")}</span>
            </Link>
          );
        })}
      </nav>

      <main className="sim-main">
        <header className="sim-topbar">
          <div className="sim-topbar-start">
            <button type="button" className="sim-icon-button sim-menu-button" aria-label="Open navigation menu" onClick={() => setSidebarOpen(true)}><Menu size={20} /></button>
            <div className="sim-breadcrumb"><span>IoBM Karachi</span><span>/</span><strong>{roleTitles[role]}</strong></div>
          </div>
          <div className="sim-topbar-actions">
            {!paymentLocked && <div className="sim-search-wrap">
              <form className="sim-search" onSubmit={submitSearch}>
                <Search size={16} />
                <input aria-label="Search navigation" placeholder="Search pages…" value={search} onChange={(event) => setSearch(event.target.value)} onFocus={() => setNotificationsOpen(false)} />
                <kbd>⌘ K</kbd>
              </form>
              {search && (
                <div className="sim-search-results">
                  {results.map((result) => <button key={result.to} type="button" onClick={() => chooseSearchResult(result.to)}>{result.label}<span>Open page →</span></button>)}
                  {results.length === 0 && <span>No matching pages</span>}
                </div>
              )}
            </div>}
            {!paymentLocked && <div className="sim-notification-wrap">
              <button type="button" className={`sim-icon-button sim-notification-trigger${notificationsOpen ? " sim-notification-selected" : ""}`} aria-label={`Notifications, ${unreadCount} unread`} onClick={() => setNotificationsOpen(!notificationsOpen)}>
                <Bell size={18} />{unreadCount > 0 && <span className="sim-notification-badge">{unreadCount}</span>}
              </button>
              {notificationsOpen && <NotificationPopover role={role} studentId={currentStudent?.id} onClose={() => setNotificationsOpen(false)} />}
            </div>}
            <span className="sim-topbar-divider" />
            <div className="sim-profile-summary"><Avatar name={profile.name} photo={profile.photo} /><div><strong>{profile.name}</strong><small>{user?.email || profile.sub}</small></div></div>
            <button type="button" className="sim-button sim-button-outline sim-logout-button" onClick={() => { logout(); navigate("/login", { replace: true }); }}><LogOut size={15} />Log out</button>
          </div>
        </header>
        <div className="sim-content">
          {dataError && <p className="sim-auth-message sim-auth-error" role="alert">Transport data could not be loaded: {dataError}</p>}
          <Outlet />
          <footer className="sim-footer"><span>IoBM UniRide · Karachi, Pakistan</span><span>Campus transport operations</span></footer>
        </div>
      </main>
      <ToastHost toasts={toastQueue} />
      {supportOpen && (
        <Modal title="IoBM transport desk" description="Demo contact details for the transport office." onClose={() => setSupportOpen(false)} size="small">
          <div className="sim-support-card"><span className="sim-support-phone">+92 21 111 002 004</span><p>Office hours: Monday–Saturday, 8:00 AM–5:00 PM<br />Korangi Creek Road, Karachi</p><button className="sim-button sim-button-primary" type="button" onClick={() => { actions.addNotification({ title: "Transport desk contacted", body: `${profile.name} requested a callback from the IoBM transport desk.`, category: "Support", roles: ["admin"] }); setSupportOpen(false); }}>Request a callback</button></div>
        </Modal>
      )}
    </div>
  );
}
