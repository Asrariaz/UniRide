import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import DashboardLayout from "./components/DashboardLayout.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import { useSimulator } from "./context/SimulatorContext.jsx";
import { hasApprovedSemesterPayment } from "./data/semesterPayments.js";
import AuthPage, { HomeRedirect } from "./pages/AuthPage.jsx";
import TransitLoader from "./components/TransitLoader.jsx";
import { LaunchSplash, OnboardingFlow } from "./components/WelcomeFlow.jsx";

const loadStudentPage = (name) => lazy(() => import("./pages/StudentPages.jsx").then((pages) => ({ default: pages[name] })));
const loadDriverPage = (name) => lazy(() => import("./pages/DriverPages.jsx").then((pages) => ({ default: pages[name] })));
const loadAdminPage = (name) => lazy(() => import("./pages/AdminPages.jsx").then((pages) => ({ default: pages[name] })));
const StudentHome = loadStudentPage("StudentHome");
const StudentPaymentPage = loadStudentPage("StudentPaymentPage");
const StudentSeatsPage = loadStudentPage("StudentSeatsPage");
const StudentJourneysPage = loadStudentPage("StudentJourneysPage");
const StudentChatPage = loadStudentPage("StudentChatPage");
const LiveJourneyPage = loadStudentPage("LiveJourneyPage");
const DriverHome = loadDriverPage("DriverHome");
const DriverPassengersPage = loadDriverPage("DriverPassengersPage");
const AdminHome = loadAdminPage("AdminHome");
const AdminDirectoryPage = loadAdminPage("AdminDirectoryPage");
const AdminPaymentsPage = loadAdminPage("AdminPaymentsPage");
const AdminChatsPage = loadAdminPage("AdminChatsPage");
const AdminAlertsPage = loadAdminPage("AdminAlertsPage");
const AdminAnalyticsPage = loadAdminPage("AdminAnalyticsPage");
const AdminAccountsPage = lazy(() => import("./pages/AdminAccountsPage.jsx"));
const NotificationsPage = lazy(() => import("./pages/NotificationsPage.jsx"));

function RoleRoute({ role, children }) {
  const { user, loading } = useAuth();
  const { state, currentStudent, actions } = useSimulator();
  const location = useLocation();
  const student = user?.role === "student"
    ? state.students.find((entry) => entry.id === user.studentId)
      || { ...user.profile, id: user.studentId || user.profile?.id || "", name: user.name, email: user.email }
    : null;

  useEffect(() => {
    if (student && currentStudent?.id !== student.id) actions.activateStudent(student.id);
  }, [student, currentStudent?.id, actions]);

  if (loading) return <TransitLoader label="Checking your pass…" />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (user.role !== role) {
    return <Navigate to={user.role === "student" ? "/student" : `/${user.role}`} replace />;
  }
  if (role === "student" && !student?.id) {
    return <Navigate to="/login" replace />;
  }
  if (role === "student" && currentStudent?.id !== student.id) {
    return <TransitLoader label="Loading your student profile…" />;
  }
  return children;
}

function SemesterPaymentRoute({ children }) {
  const { user } = useAuth();
  const { state, dataReady, dataError, refreshTransport } = useSimulator();
  if (!dataReady) {
    if (dataError) {
      return <div className="sim-page-stack"><p className="sim-auth-message sim-auth-error" role="alert">Could not load your transport access: {dataError}</p><button className="sim-button sim-button-primary" type="button" onClick={refreshTransport}>Retry</button></div>;
    }
    return <TransitLoader label="Checking your transport access…" />;
  }
  return hasApprovedSemesterPayment(state.payments, user?.studentId)
    ? children
    : <Navigate to="/student/payment" replace />;
}

export default function App() {
  const { loading } = useAuth();
  const [launchPhase, setLaunchPhase] = useState("splash");

  useEffect(() => {
    if (loading) return undefined;
    const timer = window.setTimeout(() => {
      setLaunchPhase(localStorage.getItem("uniride-onboarding-v1") === "complete" ? "ready" : "onboarding");
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [loading]);

  if (launchPhase === "splash") return <LaunchSplash />;
  if (launchPhase === "onboarding") {
    return (
      <OnboardingFlow onComplete={() => {
        localStorage.setItem("uniride-onboarding-v1", "complete");
        setLaunchPhase("ready");
      }} />
    );
  }

  return (
    <Suspense fallback={<TransitLoader label="Getting your ride ready…" />}>
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<AuthPage />} />
      <Route path="/register" element={<AuthPage initialMode="register" />} />
      <Route path="/student" element={<RoleRoute role="student"><DashboardLayout role="student" /></RoleRoute>}>
        <Route index element={<SemesterPaymentRoute><StudentHome /></SemesterPaymentRoute>} />
        <Route path="payment" element={<StudentPaymentPage />} />
        <Route path="seats" element={<SemesterPaymentRoute><StudentSeatsPage /></SemesterPaymentRoute>} />
        <Route path="journeys" element={<SemesterPaymentRoute><StudentJourneysPage /></SemesterPaymentRoute>} />
        <Route path="live-journey" element={<SemesterPaymentRoute><LiveJourneyPage role="student" /></SemesterPaymentRoute>} />
        <Route path="chat" element={<SemesterPaymentRoute><StudentChatPage /></SemesterPaymentRoute>} />
        <Route path="notifications" element={<SemesterPaymentRoute><NotificationsPage role="student" /></SemesterPaymentRoute>} />
      </Route>
      <Route path="/driver" element={<RoleRoute role="driver"><DashboardLayout role="driver" /></RoleRoute>}>
        <Route index element={<DriverHome />} />
        <Route path="passengers" element={<DriverPassengersPage />} />
        <Route path="attendance" element={<DriverPassengersPage attendanceOnly />} />
        <Route path="live-journey" element={<LiveJourneyPage role="driver" />} />
        <Route path="notifications" element={<NotificationsPage role="driver" />} />
      </Route>
      <Route path="/admin" element={<RoleRoute role="admin"><DashboardLayout role="admin" /></RoleRoute>}>
        <Route index element={<AdminHome />} />
        <Route path="accounts" element={<AdminAccountsPage />} />
        <Route path="students" element={<AdminDirectoryPage entity="students" />} />
        <Route path="drivers" element={<AdminDirectoryPage entity="drivers" />} />
        <Route path="fleet" element={<AdminDirectoryPage entity="buses" />} />
        <Route path="routes" element={<AdminDirectoryPage entity="routes" />} />
        <Route path="schedules" element={<AdminDirectoryPage entity="schedules" />} />
        <Route path="payments" element={<AdminPaymentsPage />} />
        <Route path="chats" element={<AdminChatsPage />} />
        <Route path="alerts" element={<AdminAlertsPage />} />
        <Route path="analytics" element={<AdminAnalyticsPage />} />
        <Route path="notifications" element={<NotificationsPage role="admin" />} />
      </Route>
      <Route path="*" element={<HomeRedirect />} />
    </Routes>
    </Suspense>
  );
}
