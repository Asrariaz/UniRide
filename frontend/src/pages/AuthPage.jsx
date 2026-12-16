import { useState } from "react";
import {
  ArrowRight,
  BusFront,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  MapPin,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useSimulator } from "../context/SimulatorContext.jsx";
import { karachiAreas, pickupPointsByArea } from "../data/transportOptions.js";
import TransitLoader from "../components/TransitLoader.jsx";
import MobilityArtwork from "../components/MobilityArtwork.jsx";

const roles = [
  { id: "student", label: "Student", description: "Campus rider" },
  { id: "driver", label: "Driver", description: "Fleet operator" },
  { id: "admin", label: "Admin", description: "Transport office" },
];
const demoAccounts = {
  student: { email: "demo.ayesha@iobm.edu.pk", password: "RideDemo2026!" },
  driver: { email: "demo.usman@iobm.edu.pk", password: "RideDemo2026!" },
  admin: { email: "demo.admin@iobm.edu.pk", password: "RideDemo2026!" },
};

function roleHome(role) {
  return role === "student" ? "/student" : `/${role}`;
}

export function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <TransitLoader label="Checking your pass…" />;
  return <Navigate to={user ? roleHome(user.role) : "/login"} replace />;
}

function KarachiRouteIllustration() {
  return (
    <figure className="auth-city-figure" aria-labelledby="auth-city-caption">
      <svg className="auth-city-art" viewBox="0 0 840 520" role="img" aria-labelledby="city-title city-description">
        <title id="city-title">UniRide shuttle crossing Karachi on its campus route</title>
        <desc id="city-description">A teal shuttle travels past a Karachi skyline, following an amber route between pickup stops and the university.</desc>
        <defs>
          <pattern id="auth-window-grid" width="22" height="24" patternUnits="userSpaceOnUse">
            <path d="M5 5h8v9H5z" fill="#d5c6a9" opacity=".48" />
          </pattern>
        </defs>
        <path d="M0 347h840v173H0z" fill="#132c35" />
        <path d="M0 344h840" stroke="#607477" strokeWidth="2" opacity=".48" />
        <path d="M35 346V211h93v135M48 211v-33h66v33M156 346V143h94v203M169 143V119h68v24M275 346V220h87v126M290 220v-27h56v27" fill="#273f46" />
        <path d="M35 211h93v135H35zm121-68h94v203h-94zm119 77h87v126h-87z" fill="url(#auth-window-grid)" />
        <path d="M387 346V195h55v-31h35v31h53v151M402 195h123" fill="#334d51" />
        <path d="M399 225h120v121H399z" fill="url(#auth-window-grid)" />
        <path d="M550 346V190h77v-37h45v37h70v156" fill="#263d44" />
        <path d="M562 208h166v138H562z" fill="url(#auth-window-grid)" />
        <path d="M684 346V130h95v216M697 130h69v-20h-69z" fill="#344a4d" />
        <path d="M694 145h75v201h-75z" fill="url(#auth-window-grid)" />
        <path d="M742 346c0-36 20-65 46-65s46 29 46 65" fill="#31494c" />
        <path d="M757 346c0-27 14-48 31-48s31 21 31 48" fill="#baad92" opacity=".78" />
        <path d="M0 372h840M0 482h840" stroke="#54676a" strokeWidth="2" opacity=".55" />
        <path d="M57 427h115m54 0h105m54 0h105m54 0h105m54 0h83" stroke="#d8c99e" strokeWidth="4" strokeDasharray="35 19" opacity=".62" />
        <path d="M97 366c51-39 97 23 144-8s84 4 131-21 75 4 117-18" fill="none" stroke="#d3a85e" strokeWidth="3" strokeDasharray="2 10" strokeLinecap="round" />
        <circle className="auth-route-pulse" cx="98" cy="366" r="10" fill="#e1ae53" />
        <circle cx="98" cy="366" r="3" fill="#132c35" />
        <circle className="auth-route-pulse auth-route-pulse-late" cx="487" cy="319" r="10" fill="#e1ae53" />
        <circle cx="487" cy="319" r="3" fill="#132c35" />
        <g transform="translate(78 330)">
          <rect x="-14" y="-35" width="118" height="26" rx="4" fill="#f3ead6" />
          <text x="-3" y="-18" fill="#263c42" fontSize="10" fontFamily="Arial, sans-serif" fontWeight="700">NIPA CHOWRANGI</text>
        </g>
        <g transform="translate(486 286)">
          <rect x="-7" y="-35" width="92" height="26" rx="4" fill="#f3ead6" />
          <text x="4" y="-18" fill="#263c42" fontSize="10" fontFamily="Arial, sans-serif" fontWeight="700">IoBM CAMPUS</text>
        </g>
        <g className="auth-scene-bus" transform="translate(280 350)">
          <path d="M8 16c0-10 8-18 18-18h153c11 0 18 8 18 18v48H8z" fill="#168a82" />
          <path d="M19 18c0-7 5-12 12-12h63v27H19zm84-12h73c7 0 11 5 11 12v15h-84z" fill="#d5e7db" />
          <path d="M18 40h167v14H18z" fill="#e2ad51" />
          <path d="M129 43h44v8h-44z" fill="#f0d7a2" />
          <path d="M21 63h160" stroke="#0f5557" strokeWidth="4" />
          <circle className="auth-wheel" cx="50" cy="66" r="13" fill="#142b34" />
          <circle cx="50" cy="66" r="5" fill="#d8d1bd" />
          <circle className="auth-wheel auth-wheel-second" cx="158" cy="66" r="13" fill="#142b34" />
          <circle cx="158" cy="66" r="5" fill="#d8d1bd" />
          <path d="M193 36h10v12h-10z" fill="#e7c777" />
          <text x="32" y="52" fill="#15373a" fontSize="9" fontFamily="Arial, sans-serif" fontWeight="800" letterSpacing="2">UNIRIDE</text>
        </g>
        <path d="M594 113h52M621 87v52" stroke="#b6945c" strokeWidth="2" opacity=".4" />
        <circle cx="621" cy="113" r="36" fill="none" stroke="#b6945c" opacity=".22" />
        <path d="M611 346v-55h20v55m-14-55v-9h8v9" fill="#425558" />
        <path d="M0 344c27-20 41-18 62 0m731 0c18-18 29-20 47-8" fill="none" stroke="#7f9a89" strokeWidth="3" opacity=".7" />
      </svg>
      <figcaption id="auth-city-caption">
        <span className="auth-route-label"><span /> SAMPLE ROUTE · KARACHI</span>
        <span>NIPA Chowrangi <i /> IoBM Campus</span>
      </figcaption>
    </figure>
  );
}

export default function AuthPage({ initialMode = "login" }) {
  const { user, loading, login, submitStudentApplication } = useAuth();
  const { state } = useSimulator();
  const location = useLocation();
  const navigate = useNavigate();
  const [role, setRole] = useState("student");
  const [mode, setMode] = useState(initialMode);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [credentials, setCredentials] = useState({ email: "", password: "" });
  const [registration, setRegistration] = useState({
    name: "",
    id: "",
    email: "",
    phone: "+92 ",
    password: "",
    department: "",
    semester: "1",
    area: karachiAreas[0],
    pickupPoint: pickupPointsByArea[karachiAreas[0]][0],
    scheduleId: state.schedules[0]?.id || "",
  });

  if (loading) return <TransitLoader label="Checking your pass…" />;
  if (user) return <Navigate to={roleHome(user.role)} replace />;

  function chooseRole(nextRole) {
    setRole(nextRole);
    setMode("login");
    setError("");
    setMessage("");
    setCredentials({ email: "", password: "" });
  }

  async function submitLogin(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const result = await login(role, credentials.email, credentials.password);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const requestedPath = location.state?.from?.pathname;
    navigate(requestedPath?.startsWith(`/${result.user.role}`) ? requestedPath : roleHome(result.user.role), { replace: true });
  }

  async function submitRegistration(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    const normalizedEmail = registration.email.trim().toLowerCase();
    if (!/^[^\s@]+@iobm\.edu\.pk$/i.test(normalizedEmail)) {
      setError("Apply with your authorized @iobm.edu.pk email address.");
      return;
    }
    if (!/^IOBM-\d{2}-\d{3}$/i.test(registration.id.trim())) {
      setError("Enter your IoBM student ID in the format IOBM-24-118.");
      return;
    }
    setSubmitting(true);
    const { password, ...profile } = registration;
    const result = await submitStudentApplication({
      email: normalizedEmail,
      password,
      profile: { ...profile, id: profile.id.trim(), email: normalizedEmail, semester: Number(profile.semester) },
    });
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setCredentials({ email: normalizedEmail, password: "" });
    setMessage("Application received. An administrator must approve your student account before you can sign in.");
    setMode("login");
  }

  return (
    <main className="sim-auth-page">
      <section className="sim-auth-brand-panel">
        <div className="sim-auth-brand"><span><BusFront size={22} /></span><strong>UniRide<span>.</span></strong><small>IoBM · KARACHI</small></div>
        <div className="sim-auth-story">
          <span className="sim-auth-eyebrow">KARACHI, MEET YOUR CAMPUS RIDE</span>
          <h1>Your Campus.<br /><em>Your Ride.</em></h1>
          <p>From your neighbourhood to the lecture hall. Your ride is part of the campus story.</p>
        </div>
        <figure className="auth-city-figure">
          <MobilityArtwork variant="city" />
          <figcaption><span className="auth-route-label"><span /> MORNING ROUTE</span><span>NIPA <i /> IOBM CAMPUS</span></figcaption>
        </figure>
        <div className="sim-auth-brand-footer"><ShieldCheck size={15} /> Routes, seats, and campus connections — all together.</div>
      </section>

      <section className="sim-auth-panel">
        <div className="sim-auth-card">
          <div className="sim-auth-heading">
            <span className="sim-auth-icon"><KeyRound size={19} /></span>
            <div><span className="sim-auth-eyebrow">{mode === "register" ? "STUDENT ACCESS REQUEST" : "READY WHEN YOU ARE"}</span><h2>{mode === "register" ? "Join the ride" : "Welcome back"}</h2><p>{mode === "register" ? "Apply with your IoBM details. Your account activates after admin approval." : "Pick your role and sign in to your UniRide."}</p></div>
          </div>

          <div className="sim-auth-mode-tabs" role="tablist" aria-label="Account access">
            <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setError(""); }}>Sign in</button>
            <button type="button" role="tab" aria-selected={mode === "register"} className={mode === "register" ? "active" : ""} disabled={role !== "student"} title={role !== "student" ? "Only students may apply for an account" : undefined} onClick={() => { if (role === "student") { setMode("register"); setError(""); setMessage(""); } }}>Student sign-up</button>
          </div>

          {mode === "login" ? (
            <>
              <div className="sim-auth-role-tabs" role="tablist" aria-label="Sign in as">
                {roles.map((item) => (
                  <button key={item.id} type="button" role="tab" aria-selected={role === item.id} className={role === item.id ? "sim-auth-role-active" : ""} onClick={() => chooseRole(item.id)}>
                    <strong>{item.label}</strong><small>{item.description}</small>
                  </button>
                ))}
              </div>
              <p className="sim-auth-note"><UserRound size={14} />Demo access: {demoAccounts[role].email}<button type="button" className="sim-text-button" onClick={() => setCredentials(demoAccounts[role])}>Fill sample login</button></p>
              <form className="sim-auth-form" onSubmit={submitLogin}>
                <label className="sim-field"><span>{role === "student" ? "IoBM email address" : "Authorized email address"}</span><input type="email" autoComplete="username" value={credentials.email} onChange={(event) => setCredentials({ ...credentials, email: event.target.value })} placeholder="name@iobm.edu.pk" required /></label>
                <label className="sim-field"><span>Password</span><span className="sim-password-field"><input type={showPassword ? "text" : "password"} autoComplete="current-password" value={credentials.password} onChange={(event) => setCredentials({ ...credentials, password: event.target.value })} required /><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
                {error && <p className="sim-auth-message sim-auth-error" role="alert">{error}</p>}
                {message && <p className="sim-auth-message sim-auth-success" role="status"><Check size={15} />{message}</p>}
                <button type="submit" className="sim-button sim-button-primary sim-auth-submit" disabled={submitting}>{submitting ? <span className="auth-button-loader" /> : <>Sign in as {roles.find((item) => item.id === role)?.label}<ArrowRight size={16} /></>}</button>
              </form>
            </>
          ) : (
            <form className="sim-auth-form sim-auth-register-form" onSubmit={submitRegistration}>
              <label className="sim-field"><span>Full name</span><input value={registration.name} onChange={(event) => setRegistration({ ...registration, name: event.target.value })} autoComplete="name" required /></label>
              <label className="sim-field"><span>Student ID</span><input value={registration.id} onChange={(event) => setRegistration({ ...registration, id: event.target.value })} placeholder="IOBM-24-118" required /></label>
              <label className="sim-field"><span>IoBM email address</span><input type="email" value={registration.email} onChange={(event) => setRegistration({ ...registration, email: event.target.value })} placeholder="name@iobm.edu.pk" autoComplete="email" required /></label>
              <label className="sim-field"><span>Contact number</span><input type="tel" value={registration.phone} onChange={(event) => setRegistration({ ...registration, phone: event.target.value })} placeholder="+92 300 123 4567" required /></label>
              <label className="sim-field"><span>Department</span><input value={registration.department} onChange={(event) => setRegistration({ ...registration, department: event.target.value })} required /></label>
              <label className="sim-field"><span>Create password</span><span className="sim-password-field"><input type={showPassword ? "text" : "password"} minLength={8} value={registration.password} onChange={(event) => setRegistration({ ...registration, password: event.target.value })} autoComplete="new-password" required /><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
              <label className="sim-field"><span>Semester</span><select value={registration.semester} onChange={(event) => setRegistration({ ...registration, semester: event.target.value })}>{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}</select></label>
              <label className="sim-field"><span>Residential area</span><select value={registration.area} onChange={(event) => setRegistration({ ...registration, area: event.target.value, pickupPoint: pickupPointsByArea[event.target.value][0] })}>{karachiAreas.map((area) => <option key={area}>{area}</option>)}</select></label>
              <label className="sim-field"><span>Pickup point</span><select value={registration.pickupPoint} onChange={(event) => setRegistration({ ...registration, pickupPoint: event.target.value })}>{(pickupPointsByArea[registration.area] || []).map((point) => <option key={point}>{point}</option>)}</select></label>
              <label className="sim-field"><span>Weekly schedule</span><select value={registration.scheduleId} onChange={(event) => setRegistration({ ...registration, scheduleId: event.target.value })}><option value="">Choose after your application is approved</option>{state.schedules.map((schedule) => <option key={schedule.id} value={schedule.id}>{schedule.label}</option>)}</select></label>
              {error && <p className="sim-auth-message sim-auth-error sim-auth-wide" role="alert">{error}</p>}
              <div className="sim-auth-form-actions sim-auth-wide"><button type="button" className="sim-button sim-button-outline" onClick={() => { setMode("login"); setError(""); }}>Back to sign in</button><button type="submit" className="sim-button sim-button-primary" disabled={submitting}>{submitting ? <span className="auth-button-loader" /> : <>Submit application <ArrowRight size={15} /></>}</button></div>
              <p className="sim-auth-note sim-auth-wide"><UserRound size={14} /> Student accounts stay pending until reviewed by an administrator. Drivers and admins are provisioned by the transport office.</p>
            </form>
          )}
        </div>
        <footer className="sim-auth-footer"><MapPin size={12} /> INSTITUTE OF BUSINESS MANAGEMENT · KARACHI</footer>
      </section>
    </main>
  );
}
