import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  ClipboardList,
  Sparkles,
  UserRound,
  LogOut,
  GraduationCap,
  ArrowUpRight,
  Search,
  MapPin,
  CalendarDays,
  ChevronRight,
  Menu,
  CheckCircle2,
  Users,
  Plus,
  ArrowRight,
  X,
  Info,
  RefreshCw,
} from "lucide-react";
import "./styles.css";

const branches = ["CSE", "IT", "ECE", "EE", "ME", "CE"];
const statuses = ["Applied", "Shortlisted", "Interview", "Offered", "Rejected"];
const colors = ["#64748b", "#2563eb", "#d97706", "#15803d", "#b91c1c"];
const emptyJob = {
  company: "",
  title: "",
  location: "",
  salary: "",
  description: "",
  skills: "",
  min_cgpa: 7,
  branches: ["CSE"],
  deadline: "",
};
const dateStr = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";
async function api(url, options = {}) {
  const res = await fetch("/api" + url, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error || "Request failed");
  return data;
}
function Button({ children, kind = "", className = "", ...props }) {
  return (
    <button className={"btn " + kind + " " + className} {...props}>
      {children}
    </button>
  );
}
function Brand() {
  return (
    <div className="brand">
      <span className="brand-icon">
        <GraduationCap size={25} />
      </span>
      <div>
        CampusHire<span className="brand-ai"> AI</span>
        <small>Placement portal</small>
      </div>
    </div>
  );
}
function Field({ label, children, hint }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
function Badge({ children, tone = "neutral" }) {
  return <span className={"badge " + tone}>{children}</span>;
}
function CompanyIcon({ company }) {
  return (
    <span className="company-icon">{company.slice(0, 1).toUpperCase()}</span>
  );
}
function Empty({ title, detail }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      <p>{detail}</p>
    </div>
  );
}
function Auth({ onLogin }) {
  const [register, setRegister] = useState(false),
    [demo, setDemo] = useState(false),
    [portfolio, setPortfolio] = useState(false),
    [form, setForm] = useState({
      name: "",
      email: "",
      password: "",
      branch: "CSE",
      cgpa: 8,
    }),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    api("/config")
      .then((d) => {
        setDemo(d.demo);
        setPortfolio(d.portfolio);
      })
      .catch(() => {});
  }, []);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  async function submit(e, account) {
    e?.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await api(account || !register ? "/login" : "/register", {
        method: "POST",
        body: account || form,
      });
      onLogin(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  async function openGuest(role) {
    setBusy(true);
    setError("");
    try {
      const data = await api("/guest", { method: "POST", body: { role } });
      onLogin(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-layout">
      <section className="auth-form-area">
        <div className="auth-form">
          <Brand />
          <h1>
            {portfolio
              ? "Choose a demo"
              : register
                ? "Create an account"
                : "Sign in"}
          </h1>
          <p>
            {portfolio
              ? "Explore the placement portal as a student or coordinator."
              : register
                ? "Register as a student."
                : "Enter your email and password."}
          </p>
          {portfolio && (
            <div className="portfolio-choices">
              <button
                className="demo-choice"
                disabled={busy}
                onClick={() => openGuest("student")}
              >
                <GraduationCap size={24} />
                <div>
                  <strong>Student demo</strong>
                  <small>Find jobs, apply and match your resume.</small>
                </div>
                <ChevronRight size={18} />
              </button>
              <button
                className="demo-choice"
                disabled={busy}
                onClick={() => openGuest("admin")}
              >
                <Users size={24} />
                <div>
                  <strong>Coordinator demo</strong>
                  <small>Post jobs and manage applications.</small>
                </div>
                <ChevronRight size={18} />
              </button>
              {busy && <p role="status">Opening your workspace…</p>}
              <p className="demo-note">
                Private, temporary workspace. Use fictional information only.
              </p>
              {error && (
                <div className="error" role="alert">
                  {error}
                </div>
              )}
              <div className="existing-account">
                Already have an account? Sign in below.
              </div>
            </div>
          )}
          <form onSubmit={submit}>
            {register && (
              <Field label="Full name">
                <input
                  required
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="Your name"
                />
              </Field>
            )}
            <Field label="Email">
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                placeholder="you@college.edu"
              />
            </Field>
            <Field label="Password">
              <input
                type="password"
                required
                minLength={register ? 8 : 1}
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
                placeholder="Enter password"
              />
            </Field>
            {register && (
              <div className="form-row">
                <Field label="Branch">
                  <select
                    value={form.branch}
                    onChange={(e) => set("branch", e.target.value)}
                  >
                    {branches.map((b) => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                </Field>
                <Field label="CGPA">
                  <input
                    type="number"
                    min="0"
                    max="10"
                    step=".01"
                    required
                    value={form.cgpa}
                    onChange={(e) => set("cgpa", +e.target.value)}
                  />
                </Field>
              </div>
            )}
            {!portfolio && error && <div className="error">{error}</div>}
            <Button disabled={busy} className="full">
              {busy ? "Signing in…" : register ? "Create account" : "Sign in"}
              <ArrowRight size={17} />
            </Button>
          </form>
          {!portfolio && (
            <p className="auth-switch">
              {register ? "Already registered?" : "New to CampusHire?"}{" "}
              <button
                type="button"
                className="link"
                onClick={() => {
                  setRegister(!register);
                  setError("");
                }}
              >
                {register ? "Sign in" : "Create an account"}
              </button>
            </p>
          )}
          {demo && (
            <div className="demo-box">
              <div>
                <strong>Demo accounts</strong>
              </div>
              <p>Sign in using the sample data.</p>
              <div className="form-row">
                <Button
                  kind="secondary"
                  disabled={busy}
                  onClick={() =>
                    submit(null, {
                      email: "student@campushire.demo",
                      password: "CampusDemo123!",
                    })
                  }
                >
                  Student
                </Button>
                <Button
                  kind="secondary"
                  disabled={busy}
                  onClick={() =>
                    submit(null, {
                      email: "admin@campushire.demo",
                      password: "CampusDemo123!",
                    })
                  }
                >
                  Coordinator
                </Button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
function JobCard({ job, onApply, onAnalyze, admin }) {
  return (
    <article className="job-card">
      <div className="job-top">
        <span className="company-name">{job.company}</span>
        <Badge
          tone={
            admin ? "neutral" : job.eligibility?.allowed ? "green" : "amber"
          }
        >
          {admin
            ? "Published"
            : job.application ||
              (job.eligibility?.allowed ? "Eligible" : "Not eligible")}
        </Badge>
      </div>
      <h3>{job.title}</h3>
      <div className="job-meta">
        <span>
          <MapPin size={14} />
          {job.location}
        </span>
        <span>{job.salary}</span>
      </div>
      <p className="job-description">{job.description}</p>
      <div className="skills">
        {job.skills.slice(0, 6).map((s) => (
          <span key={s}>{s}</span>
        ))}
      </div>
      <div className="job-bottom">
        <span>
          <CalendarDays size={14} />
          Apply by {dateStr(job.deadline)}
        </span>
        <span>
          CGPA {Number(job.min_cgpa).toFixed(1)}+ · {job.branches.join(", ")}
        </span>
        {!admin && (
          <div className="job-actions">
            <Button
              kind="secondary"
              onClick={() => onAnalyze(job.id)}
              aria-label={"Analyze fit for " + job.title}
            >
              Check match
            </Button>
            <Button
              disabled={!job.eligibility?.allowed || !!job.application}
              onClick={() => onApply(job)}
            >
              {job.application ? "Applied" : "Apply"}
              <ArrowUpRight size={14} />
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}
function Stat({ label, value, icon: Icon }) {
  return (
    <div className="stat">
      <div className="stat-top">
        <span>{label}</span>
        <Icon size={18} />
      </div>
      <div className="stat-value">{value}</div>
    </div>
  );
}
function Dashboard({ user, jobs, apps, stats, go, onApply, onAnalyze }) {
  const admin = user.role === "admin";
  const count = (s) =>
    stats?.applications?.find((a) => a.status === s)?.count || 0;
  const total = apps.length;
  return (
    <>
      <div className="welcome">
        <div>
          <h1>{admin ? "Placement dashboard" : "Dashboard"}</h1>
          <p>
            {admin
              ? user.name
              : user.name +
                " · " +
                user.branch +
                " · CGPA " +
                Number(user.cgpa).toFixed(2)}
          </p>
        </div>
        <Button onClick={() => go(admin ? "post" : "jobs")}>
          {admin && <Plus size={17} />}
          {admin ? "Post a job" : "Browse jobs"}
          {!admin && <ArrowRight size={16} />}
        </Button>
      </div>
      <div className="stats-grid">
        <Stat
          label="Open jobs"
          value={stats?.jobs ?? jobs.length}
          icon={BriefcaseBusiness}
        />
        <Stat
          label={admin ? "Registered students" : "Applications"}
          value={admin ? (stats?.students ?? 0) : total}
          icon={admin ? Users : ClipboardList}
        />
        <Stat
          label="Shortlisted / interview"
          value={count("Shortlisted") + count("Interview")}
          icon={ClipboardList}
        />
        <Stat label="Offers" value={count("Offered")} icon={CheckCircle2} />
      </div>
      <div className="dashboard-grid">
        <section className="panel pipeline">
          <div className="panel-title">
            <h2>Application status</h2>
            <button className="link" onClick={() => go("applications")}>
              View applications <ChevronRight size={16} />
            </button>
          </div>
          {statuses.map((status, i) => (
            <div className="pipeline-row" key={status}>
              <span>{status}</span>
              <div
                className="track"
                role="progressbar"
                aria-label={status}
                aria-valuenow={count(status)}
                aria-valuemax={Math.max(total, 1)}
              >
                <i
                  style={{
                    width: (total ? (count(status) / total) * 100 : 0) + "%",
                    background: colors[i],
                  }}
                />
              </div>
              <strong>{count(status)}</strong>
            </div>
          ))}
        </section>
        <section className="panel feature-panel">
          <h2>{admin ? "Pending applications" : "Resume match"}</h2>
          {admin ? (
            <>
              <strong className="feature-count">{count("Applied")}</strong>
              <p>Applications awaiting review.</p>
            </>
          ) : (
            <>
              <p>Compare your resume with a job's requirements.</p>
              <ul className="feature-list">
                <li>Match score</li>
                <li>Missing skills</li>
                <li>Interview questions</li>
              </ul>
            </>
          )}
          <Button
            kind="secondary"
            onClick={() => go(admin ? "applications" : "analysis")}
          >
            {admin ? "Review applications" : "Analyze resume"}
            <ArrowRight size={16} />
          </Button>
        </section>
      </div>
      <div className="section-heading">
        <h2>Recent jobs</h2>
        <button className="link" onClick={() => go("jobs")}>
          View all <ChevronRight size={16} />
        </button>
      </div>
      {jobs.length ? (
        <div className="jobs-grid">
          {jobs.slice(0, 3).map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onApply={onApply}
              onAnalyze={onAnalyze}
              admin={admin}
            />
          ))}
        </div>
      ) : (
        <Empty
          title="No opportunities yet"
          detail="New postings will appear here."
        />
      )}
    </>
  );
}
function Jobs({ jobs, admin, onApply, onAnalyze, onPost }) {
  const [search, setSearch] = useState(""),
    [filter, setFilter] = useState("All");
  const visible = jobs.filter(
    (j) =>
      (j.title + " " + j.company + " " + j.skills.join(" "))
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (filter === "All" ||
        (filter === "Eligible" ? j.eligibility?.allowed : !!j.application)),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Jobs</h1>
        </div>
        {admin && (
          <Button onClick={onPost}>
            <Plus size={17} /> Post a job
          </Button>
        )}
      </div>
      <div className="filter-bar">
        <div className="search">
          <Search size={18} />
          <input
            aria-label="Search opportunities"
            placeholder="Search roles, companies, skills…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {!admin && (
          <div className="tabs">
            {["All", "Eligible", "Applied"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={filter === f ? "active" : ""}
              >
                {f}
              </button>
            ))}
          </div>
        )}
        <span className="muted">{visible.length} roles</span>
      </div>
      {visible.length ? (
        <div className="jobs-grid">
          {visible.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onApply={onApply}
              onAnalyze={onAnalyze}
              admin={admin}
            />
          ))}
        </div>
      ) : (
        <Empty
          title="No matching jobs"
          detail="Try changing your search or filter."
        />
      )}
    </>
  );
}
function Applications({ apps, admin, onStatus, go }) {
  const [filter, setFilter] = useState("All");
  const list = apps.filter((a) => filter === "All" || a.status === filter);
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{admin ? "Manage applications" : "My applications"}</h1>
        </div>
      </div>
      <div className="filter-bar">
        <div className="tabs overflow">
          {["All", ...statuses].map((s) => (
            <button
              key={s}
              className={filter === s ? "active" : ""}
              onClick={() => setFilter(s)}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="panel table-panel">
        {list.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Company / Role</th>
                  {admin && <th>Student</th>}
                  <th>Applied</th>
                  <th>Status</th>
                  {admin && <th>Update</th>}
                </tr>
              </thead>
              <tbody>
                {list.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <div className="table-company">
                        <CompanyIcon company={a.company} />
                        <div>
                          <strong>{a.company}</strong>
                          <small>{a.title}</small>
                        </div>
                      </div>
                    </td>
                    {admin && (
                      <td>
                        {a.student}
                        <small className="block muted">
                          {a.branch} · {a.cgpa}
                        </small>
                      </td>
                    )}
                    <td>{dateStr(a.created_at)}</td>
                    <td>
                      <Badge
                        tone={
                          a.status === "Offered"
                            ? "green"
                            : a.status === "Rejected"
                              ? "red"
                              : a.status === "Interview" ||
                                  a.status === "Shortlisted"
                                ? "amber"
                                : "neutral"
                        }
                      >
                        {a.status}
                      </Badge>
                    </td>
                    {admin && (
                      <td>
                        <select
                          aria-label={"Status for " + a.student}
                          value={a.status}
                          onChange={(e) => onStatus(a.id, e.target.value)}
                        >
                          {statuses.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <>
            <Empty
              title="No applications here"
              detail={
                admin
                  ? "Student applications will appear as they are submitted."
                  : "Apply to an eligible opportunity to start tracking it."
              }
            />
            {!admin && (
              <div className="center">
                <Button onClick={() => go("jobs")}>
                  Browse roles
                  <ArrowRight size={16} />
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
function Analyzer({ jobs, user, selected, onError }) {
  const [jobId, setJobId] = useState(selected || jobs[0]?.id || ""),
    [resume, setResume] = useState(user.resume || ""),
    [useAI, setUseAI] = useState(false),
    [result, setResult] = useState(null),
    [history, setHistory] = useState([]),
    [busy, setBusy] = useState(false);
  const refresh = () =>
    api("/analyses")
      .then((d) => setHistory(d.analyses))
      .catch((e) => onError(e.message));
  useEffect(() => {
    refresh();
  }, []);
  async function analyze(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const d = await api("/analyze", {
        method: "POST",
        body: { jobId: +jobId, resume, useAI },
      });
      setResult(d.analysis.result);
      refresh();
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Resume match</h1>
          <p>Compare your resume with a selected job.</p>
        </div>
      </div>
      <div className="analyzer-grid">
        <section className="panel">
          <h2>Resume and job</h2>
          <p className="muted">
            Optional AI advice only receives the job title and skill gaps, not
            your resume.
          </p>
          <form onSubmit={analyze}>
            <Field label="Target opportunity">
              <select
                required
                value={jobId}
                onChange={(e) => setJobId(e.target.value)}
              >
                <option value="">Choose a role</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.company} — {j.title}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label="Resume text"
              hint={resume.length + " / 12,000 characters"}
            >
              <textarea
                required
                minLength={20}
                maxLength={12000}
                rows={9}
                placeholder="Paste the text from your resume…"
                value={resume}
                onChange={(e) => setResume(e.target.value)}
              />
            </Field>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={useAI}
                onChange={(e) => setUseAI(e.target.checked)}
              />{" "}
              Include AI advice (if configured)
            </label>
            <Button className="full" disabled={busy || !jobs.length}>
              {busy ? "Analyzing…" : "Analyze resume"}
              <Sparkles size={17} />
            </Button>
          </form>
        </section>
        <section className="panel results">
          {result ? (
            <>
              <div className="panel-title">
                <h2>Match result</h2>
              </div>
              <div className="score-row">
                <div
                  className="score-ring"
                  style={{ "--score": result.score + "%" }}
                >
                  <div>
                    <strong>{result.score}%</strong>
                    <small>Match score</small>
                  </div>
                </div>
                <div>
                  <h3>Resume match score</h3>
                  <p className="muted">
                    A skill-matching estimate, not a hiring prediction.
                  </p>
                  <small>{result.method}</small>
                </div>
              </div>
              <div className="score-details">
                <div>
                  <span>Skill coverage</span>
                  <strong>{result.skillCoverage}%</strong>
                </div>
                <div>
                  <span>Text similarity</span>
                  <strong>{result.similarity}%</strong>
                </div>
              </div>
              <h3>Matched skills</h3>
              <div className="skills green-skills">
                {result.matched.length ? (
                  result.matched.map((s) => <span key={s}>{s}</span>)
                ) : (
                  <p className="muted">No exact skills found.</p>
                )}
              </div>
              <h3>Missing skills</h3>
              <div className="skills missing-skills">
                {result.missing.length ? (
                  result.missing.map((s) => <span key={s}>{s}</span>)
                ) : (
                  <p className="muted">All listed skills matched.</p>
                )}
              </div>
              <h3>Suggestions</h3>
              <ul className="insight-list">
                {result.recommendations.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              <h3>Practice questions</h3>
              <ul className="insight-list">
                {result.questions.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              {result.aiAdvice && (
                <div className="ai-advice">
                  <h3>AI preparation plan</h3>
                  <p>{result.aiAdvice}</p>
                </div>
              )}
              {result.aiUnavailable && (
                <p className="muted">
                  Optional AI service unavailable. Local analysis still works.
                </p>
              )}
            </>
          ) : (
            <div className="result-empty">
              <h2>No analysis yet</h2>
              <p>Select a job and enter your resume to get a match score.</p>
            </div>
          )}
        </section>
      </div>
      <div className="section-heading">
        <h2>Previous analyses</h2>
      </div>
      <div className="panel history">
        {history.length ? (
          history.map((h) => (
            <button
              className="history-row"
              key={h.id}
              onClick={() => setResult(h.result)}
            >
              <div>
                <strong>{h.company || "Removed opportunity"}</strong>
                <small>
                  {h.title} · {dateStr(h.created_at)}
                </small>
              </div>
              <Badge tone="green">{h.result.score}%</Badge>
              <ChevronRight size={17} />
            </button>
          ))
        ) : (
          <Empty
            title="No analyses yet"
            detail="Run an analysis to see your history."
          />
        )}
      </div>
    </>
  );
}
function Profile({ user, onSave, onError }) {
  const [form, setForm] = useState({ ...user, cgpa: Number(user.cgpa) }),
    [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const d = await api("/profile", {
        method: "PUT",
        body: {
          name: form.name,
          branch: form.branch,
          cgpa: form.cgpa,
          resume: form.resume,
        },
      });
      onSave(d.user);
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>My profile</h1>
        </div>
      </div>
      <section className="panel narrow">
        <div className="profile-header">
          <span className="avatar large">{user.name[0]}</span>
          <div>
            <h2>{user.name}</h2>
            <p className="muted">{user.email}</p>
          </div>
        </div>
        <form onSubmit={submit}>
          <Field label="Full name">
            <input
              required
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
            />
          </Field>
          <div className="form-row">
            <Field label="Branch">
              <select
                value={form.branch}
                onChange={(e) => set("branch", e.target.value)}
              >
                {branches.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </Field>
            <Field label="CGPA">
              <input
                required
                type="number"
                min="0"
                max="10"
                step=".01"
                value={form.cgpa}
                onChange={(e) => set("cgpa", +e.target.value)}
              />
            </Field>
          </div>
          <Field
            label="Resume text"
            hint="Paste your resume text to reuse it for AI matching. Eligibility in this demo uses self-reported details."
          >
            <textarea
              rows={10}
              maxLength={12000}
              value={form.resume}
              onChange={(e) => set("resume", e.target.value)}
            />
          </Field>
          <Button disabled={busy}>{busy ? "Saving…" : "Save changes"}</Button>
        </form>
      </section>
    </>
  );
}
function PostJob({ onSuccess, onError }) {
  const [f, setF] = useState(emptyJob),
    [busy, setBusy] = useState(false);
  const set = (key, value) => setF((x) => ({ ...x, [key]: value }));
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/jobs", {
        method: "POST",
        body: {
          ...f,
          skills: f.skills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        },
      });
      onSuccess();
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Post a job</h1>
        </div>
      </div>
      <section className="panel narrow">
        <form onSubmit={submit}>
          <div className="form-row">
            <Field label="Company">
              <input
                required
                maxLength={120}
                value={f.company}
                onChange={(e) => set("company", e.target.value)}
                placeholder="Company name"
              />
            </Field>
            <Field label="Job title">
              <input
                required
                maxLength={120}
                value={f.title}
                onChange={(e) => set("title", e.target.value)}
                placeholder="Software Engineer"
              />
            </Field>
          </div>
          <div className="form-row">
            <Field label="Location">
              <input
                required
                value={f.location}
                onChange={(e) => set("location", e.target.value)}
                placeholder="Bengaluru"
              />
            </Field>
            <Field label="Compensation">
              <input
                required
                value={f.salary}
                onChange={(e) => set("salary", e.target.value)}
                placeholder="10–14 LPA"
              />
            </Field>
          </div>
          <Field label="Description">
            <textarea
              required
              minLength={10}
              maxLength={5000}
              rows={5}
              value={f.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </Field>
          <Field label="Required skills" hint="Separate skills with commas.">
            <input
              required
              value={f.skills}
              onChange={(e) => set("skills", e.target.value)}
              placeholder="React, JavaScript, SQL"
            />
          </Field>
          <div className="form-row">
            <Field label="Minimum CGPA">
              <input
                type="number"
                required
                min="0"
                max="10"
                step=".01"
                value={f.min_cgpa}
                onChange={(e) => set("min_cgpa", +e.target.value)}
              />
            </Field>
            <Field label="Deadline">
              <input
                type="date"
                required
                min={new Date().toISOString().slice(0, 10)}
                value={f.deadline}
                onChange={(e) => set("deadline", e.target.value)}
              />
            </Field>
          </div>
          <div className="field">
            <span>Eligible branches</span>
            <div className="branch-options">
              {branches.map((b) => (
                <label key={b}>
                  <input
                    type="checkbox"
                    checked={f.branches.includes(b)}
                    onChange={(e) =>
                      set(
                        "branches",
                        e.target.checked
                          ? [...f.branches, b]
                          : f.branches.filter((x) => x !== b),
                      )
                    }
                  />
                  {b}
                </label>
              ))}
            </div>
          </div>
          <Button disabled={busy || !f.branches.length}>
            {busy ? "Publishing…" : "Publish job"}
            <ArrowRight size={17} />
          </Button>
        </form>
      </section>
    </>
  );
}
function App() {
  const [user, setUser] = useState(null),
    [loading, setLoading] = useState(true),
    [page, setPage] = useState("dashboard"),
    [jobs, setJobs] = useState([]),
    [apps, setApps] = useState([]),
    [stats, setStats] = useState(null),
    [toast, setToast] = useState(null),
    [selected, setSelected] = useState(null),
    [mobile, setMobile] = useState(false),
    [pendingJob, setPendingJob] = useState(null),
    [applying, setApplying] = useState(false),
    [fetching, setFetching] = useState(false),
    [switching, setSwitching] = useState(false);
  const refreshVersion = useRef(0);
  const notify = (message, type = "error") => setToast({ message, type });
  async function refresh() {
    const version = ++refreshVersion.current;
    setFetching(true);
    try {
      const [a, b, c] = await Promise.all([
        api("/jobs"),
        api("/applications"),
        api("/stats"),
      ]);
      if (version !== refreshVersion.current) return;
      setJobs(a.jobs);
      setApps(b.applications);
      setStats(c);
    } catch (err) {
      if (version === refreshVersion.current) notify(err.message);
    } finally {
      if (version === refreshVersion.current) setFetching(false);
    }
  }
  useEffect(() => {
    api("/me")
      .then((d) => setUser(d.user))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    if (user) refresh();
  }, [user?.id]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  const go = (p) => {
    setPage(p);
    setMobile(false);
    window.scrollTo(0, 0);
  };
  const analyze = (id) => {
    setSelected(id);
    go("analysis");
  };
  async function apply() {
    if (!pendingJob) return;
    setApplying(true);
    try {
      await api("/jobs/" + pendingJob.id + "/apply", { method: "POST" });
      setPendingJob(null);
      notify("Application submitted successfully", "success");
      await refresh();
    } catch (e) {
      notify(e.message);
    } finally {
      setApplying(false);
    }
  }
  async function updateStatus(id, status) {
    try {
      await api("/applications/" + id, { method: "PATCH", body: { status } });
      notify("Application updated", "success");
      await refresh();
    } catch (e) {
      notify(e.message);
    }
  }
  async function logout() {
    try {
      await api("/logout", { method: "POST" });
      ++refreshVersion.current;
      setUser(null);
      setPage("dashboard");
      setJobs([]);
      setApps([]);
      setStats(null);
      setPendingJob(null);
      setSelected(null);
      setFetching(false);
    } catch (e) {
      notify(e.message);
    }
  }
  async function switchDemoRole() {
    setSwitching(true);
    try {
      const role = user.role === "student" ? "admin" : "student";
      const data = await api("/guest/switch", {
        method: "POST",
        body: { role },
      });
      ++refreshVersion.current;
      setJobs([]);
      setApps([]);
      setStats(null);
      setPendingJob(null);
      setSelected(null);
      setFetching(false);
      go("dashboard");
      setUser(data.user);
    } catch (err) {
      notify(err.message);
    } finally {
      setSwitching(false);
    }
  }
  if (loading)
    return (
      <div className="loading">
        <GraduationCap size={36} />
        <h2>CampusHire AI</h2>
        <p>Loading workspace…</p>
      </div>
    );
  if (!user) return <Auth onLogin={setUser} />;
  const admin = user.role === "admin";
  const nav = [
    ["dashboard", "Dashboard", LayoutDashboard],
    ["jobs", "Jobs", BriefcaseBusiness],
    ["applications", admin ? "Applications" : "My applications", ClipboardList],
    ...(admin
      ? [["post", "Post a job", Plus]]
      : [
          ["analysis", "Resume match", Sparkles],
          ["profile", "My profile", UserRound],
        ]),
  ];
  return (
    <div className="app-shell">
      {mobile && (
        <div className="mobile-overlay" onClick={() => setMobile(false)} />
      )}
      <aside className={"sidebar " + (mobile ? "mobile-open" : "")}>
        <Brand />
        <nav>
          {nav.map(([id, label, Icon]) => (
            <button
              className={page === id ? "nav-link active" : "nav-link"}
              key={id}
              onClick={() => {
                if (id === "analysis") setSelected(null);
                go(id);
              }}
            >
              <Icon size={20} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          {user.isDemo && (
            <div className="demo-role-switch">
              <small>Demo workspace</small>
              <Button
                kind="secondary"
                className="full"
                disabled={switching || applying || fetching}
                onClick={switchDemoRole}
              >
                <RefreshCw size={16} />
                {switching
                  ? "Switching…"
                  : admin
                    ? "Switch to Student"
                    : "Switch to Coordinator"}
              </Button>
            </div>
          )}
          <div className="side-user">
            <span className="avatar">{user.name[0]}</span>
            <div>
              <strong>{user.name}</strong>
              <small>{admin ? "Coordinator" : "Student"}</small>
            </div>
            <button onClick={logout} title="Sign out" aria-label="Sign out">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="hamburger"
              aria-label="Open navigation"
              onClick={() => setMobile(true)}
            >
              <Menu />
            </button>
            <strong>{nav.find((x) => x[0] === page)?.[1]}</strong>
          </div>
          <div className="topbar-right">
            <button
              className="refresh"
              title="Refresh data"
              aria-label="Refresh data"
              disabled={fetching}
              onClick={refresh}
            >
              <RefreshCw size={17} />
            </button>
            <span className="account-role">
              {admin ? "Coordinator" : "Student"}
            </span>
            <span className="avatar">{user.name[0]}</span>
          </div>
        </header>
        <div className="content">
          {page === "dashboard" && (
            <Dashboard
              user={user}
              jobs={jobs}
              apps={apps}
              stats={stats}
              go={go}
              onApply={setPendingJob}
              onAnalyze={analyze}
            />
          )}
          {page === "jobs" && (
            <Jobs
              jobs={jobs}
              admin={admin}
              onApply={setPendingJob}
              onAnalyze={analyze}
              onPost={() => go("post")}
            />
          )}
          {page === "applications" && (
            <Applications
              apps={apps}
              admin={admin}
              onStatus={updateStatus}
              go={go}
            />
          )}
          {page === "analysis" && !admin && (
            <Analyzer
              key={selected || "default"}
              user={user}
              jobs={jobs}
              selected={selected}
              onError={notify}
            />
          )}
          {page === "profile" && !admin && (
            <Profile
              user={user}
              onSave={(u) => {
                setUser(u);
                notify("Profile saved", "success");
                refresh();
              }}
              onError={notify}
            />
          )}
          {page === "post" && admin && (
            <PostJob
              onSuccess={() => {
                notify("Job published", "success");
                go("jobs");
                refresh();
              }}
              onError={notify}
            />
          )}
        </div>
      </main>
      {toast && (
        <div role="status" className={"toast " + toast.type}>
          {toast.type === "success" ? (
            <CheckCircle2 size={20} />
          ) : (
            <Info size={20} />
          )}
          <span>{toast.message}</span>
          <button aria-label="Dismiss" onClick={() => setToast(null)}>
            <X size={17} />
          </button>
        </div>
      )}
      {pendingJob && (
        <div
          className="modal-overlay"
          onClick={() => !applying && setPendingJob(null)}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="Confirm application"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              aria-label="Close"
              disabled={applying}
              onClick={() => setPendingJob(null)}
            >
              <X />
            </button>
            <CompanyIcon company={pendingJob.company} />
            <h2>Apply to {pendingJob.company}?</h2>
            <p>
              {pendingJob.title} · {pendingJob.location}
            </p>
            <p>Submit your application with your current profile?</p>
            <div className="form-row">
              <Button
                kind="secondary"
                disabled={applying}
                onClick={() => setPendingJob(null)}
              >
                Cancel
              </Button>
              <Button disabled={applying} onClick={apply}>
                {applying ? "Submitting…" : "Confirm application"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
