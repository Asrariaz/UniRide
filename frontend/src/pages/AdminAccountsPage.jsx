import { useEffect, useState } from "react";
import { Check, CircleAlert, Plus, Shield, UserRound, X } from "lucide-react";
import { apiRequest } from "../lib/api.js";
import { PageHeading, Panel, StatusPill } from "../components/TransportComponents.jsx";
import { useSimulator } from "../context/SimulatorContext.jsx";

const emptyForm = { role: "student", name: "", email: "", password: "", studentId: "", driverId: "", area: "" };

export default function AdminAccountsPage() {
  const { refreshTransport } = useSimulator();
  const [accounts, setAccounts] = useState([]);
  const [applications, setApplications] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const [accountResult, applicationResult] = await Promise.all([
        apiRequest("/admin/accounts"),
        apiRequest("/admin/applications"),
      ]);
      setAccounts(accountResult.accounts);
      setApplications(applicationResult.applications);
      await refreshTransport();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, []);

  async function createAccount(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      await apiRequest("/admin/accounts", { method: "POST", body: JSON.stringify({
        ...form,
        profile: { id: form.studentId, name: form.name, area: form.area },
      }) });
      setForm(emptyForm);
      setNotice("Account created and ready for sign-in.");
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function reviewApplication(application, status) {
    setError("");
    setNotice("");
    try {
      await apiRequest(`/admin/applications/${application._id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setNotice(`Student application ${status}.`);
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function toggleAccount(account) {
    setError("");
    setNotice("");
    try {
      await apiRequest(`/admin/accounts/${account.id}`, {
        method: "PATCH",
        body: JSON.stringify({ active: !account.active }),
      });
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function deleteAccount(account) {
    if (!window.confirm(`Permanently remove ${account.name}'s account?`)) return;
    setError("");
    setNotice("");
    try {
      await apiRequest(`/admin/accounts/${account.id}`, { method: "DELETE" });
      setNotice("Account removed.");
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div className="sim-page-stack">
      <PageHeading eyebrow="IDENTITY & ACCESS" title={<>Account <span className="sim-heading-accent">administration.</span></>} subtitle="Create and manage student, driver, and administrator access. Student applications remain pending until reviewed here." />
      {error && <div className="sim-accounts-message sim-accounts-error" role="alert"><CircleAlert size={16} />{error}</div>}
      {notice && <div className="sim-accounts-message sim-accounts-success" role="status"><Check size={16} />{notice}</div>}

      <Panel title="Create an account" subtitle="Accounts created here are active immediately. Drivers and admins cannot self-register.">
        <form className="sim-form-grid sim-account-form" onSubmit={createAccount}>
          <label className="sim-field"><span>Account role</span><select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}><option value="student">Student</option><option value="driver">Driver</option><option value="admin">Admin</option></select></label>
          <label className="sim-field"><span>Full name</span><input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
          <label className="sim-field"><span>IoBM email</span><input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="name@iobm.edu.pk" required /></label>
          <label className="sim-field"><span>Temporary password</span><input type="password" minLength={8} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required /></label>
          {form.role === "student" && <label className="sim-field"><span>Student ID</span><input value={form.studentId} onChange={(event) => setForm({ ...form, studentId: event.target.value })} required /></label>}
          {form.role === "driver" && <label className="sim-field"><span>Driver ID</span><input value={form.driverId} onChange={(event) => setForm({ ...form, driverId: event.target.value })} required /></label>}
          {(form.role === "student" || form.role === "driver") && <label className="sim-field"><span>Pickup area</span><input value={form.area} onChange={(event) => setForm({ ...form, area: event.target.value })} required /></label>}
          <div className="sim-form-actions sim-field-wide"><button className="sim-button sim-button-primary" type="submit" disabled={submitting}><Plus size={15} />{submitting ? "Creating…" : "Create account"}</button></div>
        </form>
      </Panel>

      <Panel title="Pending student applications" subtitle="Review student requests before accounts are activated.">
        {loading ? <p className="sim-inline-empty">Loading applications…</p> : applications.length === 0 ? <p className="sim-inline-empty">No student applications are waiting for review.</p> : (
          <div className="sim-table-scroll"><table className="sim-table"><thead><tr><th>APPLICANT</th><th>STUDENT ID</th><th>AREA</th><th>SUBMITTED</th><th>REVIEW</th></tr></thead><tbody>
            {applications.map((application) => <tr key={application._id}><td><strong>{application.profile.name}</strong><small>{application.email}</small></td><td>{application.profile.id || application.profile.studentId}</td><td>{application.profile.area || "—"}</td><td>{new Date(application.createdAt).toLocaleDateString()}</td><td><div className="sim-account-actions"><button className="sim-button sim-button-primary" type="button" onClick={() => reviewApplication(application, "approved")}><Check size={14} />Approve</button><button className="sim-button sim-button-danger" type="button" onClick={() => reviewApplication(application, "rejected")}><X size={14} />Decline</button></div></td></tr>)}
          </tbody></table></div>
        )}
      </Panel>

      <Panel title="Managed accounts" subtitle="Deactivate access temporarily or remove an account permanently.">
        {loading ? <p className="sim-inline-empty">Loading accounts…</p> : accounts.length === 0 ? <p className="sim-inline-empty">No accounts have been provisioned yet.</p> : (
          <div className="sim-table-scroll"><table className="sim-table"><thead><tr><th>ACCOUNT</th><th>ROLE</th><th>STATUS</th><th>CREATED</th><th>CONTROLS</th></tr></thead><tbody>
            {accounts.map((account) => <tr key={account.id}><td><div className="sim-table-person"><span className="sim-table-bus"><UserRound size={15} /></span><span><strong>{account.name}</strong><small>{account.email}</small></span></div></td><td><span className="sim-account-role"><Shield size={13} />{account.role}</span></td><td><StatusPill tone={account.active ? "green" : "red"}>{account.active ? "Active" : "Inactive"}</StatusPill></td><td>{new Date(account.createdAt).toLocaleDateString()}</td><td><div className="sim-account-actions"><button className="sim-button sim-button-outline" type="button" onClick={() => toggleAccount(account)}>{account.active ? "Deactivate" : "Reactivate"}</button><button className="sim-button sim-button-danger" type="button" onClick={() => deleteAccount(account)}>Remove</button></div></td></tr>)}
          </tbody></table></div>
        )}
      </Panel>
    </div>
  );
}
