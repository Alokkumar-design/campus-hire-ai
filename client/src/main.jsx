import React, { useState, useEffect } from "react";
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
  TrendingUp,
  Users,
  Plus,
  ArrowRight,
  X,
  Info,
  BookOpen,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import "./styles.css";

const branches = ["CSE", "IT", "ECE", "EE", "ME", "CE"];
const statuses = ["Applied", "Shortlisted", "Interview", "Offered", "Rejected"];
const colors = [
  "#b8dbba",
  "#e1cefa",
  "#f2d6a6",
  "#bcd9ea",
  "#e9bcb8",
  "#c4ded2",
];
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
const firstName = (name) => name?.split(" ")[0];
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
        <small>PLACEMENT WORKSPACE</small>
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
function CompanyIcon({ company, index = 0 }) {
  return (
    <span
      className="company-icon"
      style={{ background: colors[index % colors.length] }}
    >
      {company.slice(0, 1).toUpperCase()}
    </span>
  );
}
function Empty({ title, detail }) {
  return (
    <div className="empty">
      <BookOpen size={30} />
      <h3>{title}</h3>
      <p>{detail}</p>
    </div>
  );
}
function Auth({ onLogin }) {
  const [register, setRegister] = useState(false),
    [demo, setDemo] = useState(false),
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
      .then((d) => setDemo(d.demo))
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
  return (
    <div className="auth-layout">
      <section className="auth-art">
        <Brand />
        <div className="auth-message">
          <span className="eyebrow">BUILT FOR YOUR NEXT STEP</span>
          <h1>
            A better path
            <br />
            to your <em>first offer.</em>
          </h1>
          <p>
            Discover opportunities, track your applications, and prepare with
            honest, skills-based AI insights.
          </p>
          <div className="auth-tiles">
            <div>
              <BriefcaseBusiness />
              <strong>Opportunities</strong>
              <small>Find roles that fit</small>
            </div>
            <div>
              <Sparkles />
              <strong>AI match</strong>
              <small>Know your skill gaps</small>
            </div>
          </div>
        </div>
        <small className="auth-footer">Your career, one step at a time.</small>
      </section>
      <section className="auth-form-area">
        <div className="auth-form">
          <div className="mobile-brand">
            <Brand />
          </div>
          <span className="eyebrow">CAMPUS PLACEMENTS</span>
          <h2>{register ? "Create your account" : "Welcome back"}</h2>
          <p>
            {register
              ? "Start exploring career opportunities."
              : "Sign in to your placement workspace."}
          </p>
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
            {error && <div className="error">{error}</div>}
            <Button disabled={busy} className="full">
              {busy ? "Signing in…" : register ? "Create account" : "Sign in"}
              <ArrowRight size={17} />
            </Button>
          </form>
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
          {demo && (
            <div className="demo-box">
              <div>
                <Info size={17} /> <strong>Explore the demo</strong>
              </div>
              <p>Try either role with sample data.</p>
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
function JobCard({ job, index, onApply, onAnalyze, admin }) {
  return (
    <article className="job-card">
      <div className="job-top">
        <CompanyIcon company={job.company} index={index} />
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
      <div className="company-name">{job.company}</div>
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
          {dateStr(job.deadline)} · CGPA {Number(job.min_cgpa).toFixed(1)}+
        </span>
        {!admin && (
          <div className="job-actions">
            <Button
              kind="secondary"
              onClick={() => onAnalyze(job.id)}
              aria-label={"Analyze fit for " + job.title}
            >
              <Sparkles size={15} /> AI fit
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
function Stat({ label, value, icon: Icon, detail, accent }) {
  return (
    <div className="stat">
      <div className="stat-top">
        <span className={"stat-icon " + accent}>
          <Icon size={20} />
        </span>
        <span>{label}</span>
      </div>
      <div className="stat-value">{value}</div>
      <small>{detail}</small>
    </div>
  );
}
function Dashboard({ user, jobs, apps, stats, go, onApply, onAnalyze }) {
  const admin = user.role === "admin",
    count = (s) => stats?.applications?.find((a) => a.status === s)?.count || 0,
    total = apps.length;
  return (
    <>
      <div className="welcome">
        <div>
          <span className="eyebrow">PLACEMENT SEASON</span>
          <h1>
            {admin
              ? "Placement overview"
              : "Good to see you, " + firstName(user.name)}
            <span className="period">.</span>
          </h1>
          <p>
            {admin
              ? "Manage opportunities and keep student applications moving."
              : "Your next opportunity starts here. Keep your momentum going."}
          </p>
          <Button onClick={() => go(admin ? "post" : "jobs")}>
            {admin ? "Post an opportunity" : "Explore opportunities"}
            <ArrowRight size={17} />
          </Button>
        </div>
        <div className="welcome-art" aria-hidden="true">
          <div className="orbit o1" />
          <div className="orbit o2" />
          <div className="art-card">
            <Sparkles size={24} />
            <span>CAREER PROGRESS</span>
            <strong>
              {admin
                ? (stats?.jobs ?? 0)
                : jobs.filter((j) => j.eligibility?.allowed).length}
            </strong>
            <small>{admin ? "active roles" : "eligible opportunities"}</small>
            <div className="art-bars">
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
          <span className="art-spark">✳</span>
        </div>
      </div>
      <div className="stats-grid">
        <Stat
          label="Active opportunities"
          value={stats?.jobs ?? jobs.length}
          icon={BriefcaseBusiness}
          detail="Open roles on campus"
          accent="mint"
        />
        <Stat
          label={admin ? "Registered students" : "Your applications"}
          value={admin ? (stats?.students ?? 0) : total}
          icon={admin ? Users : ClipboardList}
          detail={admin ? "In the placement workspace" : "Across all companies"}
          accent="cream"
        />
        <Stat
          label="Shortlisted"
          value={count("Shortlisted") + count("Interview")}
          icon={TrendingUp}
          detail="Moving to next stages"
          accent="lavender"
        />
        <Stat
          label="Offers"
          value={count("Offered")}
          icon={CheckCircle2}
          detail="Confirmed offers"
          accent="blue"
        />
      </div>
      <div className="dashboard-grid">
        <section className="panel pipeline">
          <div className="panel-title">
            <div>
              <h2>Application pipeline</h2>
              <p>Progress across recruitment stages</p>
            </div>
            <Button
              kind="plain"
              onClick={() => go("applications")}
              aria-label="View applications"
            >
              <ArrowUpRight size={19} />
            </Button>
          </div>
          {statuses.map((s, i) => (
            <div className="pipeline-row" key={s}>
              <span>{s}</span>
              <div className="track">
                <i
                  style={{
                    width: (total ? (count(s) / total) * 100 : 0) + "%",
                    background: colors[i],
                  }}
                />
              </div>
              <strong>{count(s)}</strong>
            </div>
          ))}
        </section>
        <section className="panel feature-panel">
          <div className="feature-top">
            <span className="feature-icon">
              {admin ? <ShieldCheck /> : <Sparkles />}
            </span>
            <Badge tone="green">
              {admin ? "COORDINATOR" : "AI CAREER TOOL"}
            </Badge>
          </div>
          <h2>
            {admin ? "Manage your hiring pipeline" : "Understand your job fit"}
          </h2>
          <p>
            {admin
              ? "Review student applications and update each outcome in one place."
              : "Compare your skills to a job description and get actionable preparation suggestions."}
          </p>
          <Button
            kind="secondary"
            onClick={() => go(admin ? "applications" : "analysis")}
          >
            {admin ? "Manage applications" : "Analyze my resume"}
            <ArrowRight size={16} />
          </Button>
        </section>
      </div>
      <div className="section-heading">
        <div>
          <h2>{admin ? "Recent postings" : "Latest opportunities"}</h2>
          <p>
            {admin
              ? "Recently added campus roles"
              : "Discover positions that match your profile"}
          </p>
        </div>
        <button className="link" onClick={() => go("jobs")}>
          View all <ChevronRight size={17} />
        </button>
      </div>
      {jobs.length ? (
        <div className="jobs-grid">
          {jobs.slice(0, 3).map((job, i) => (
            <JobCard
              key={job.id}
              job={job}
              index={i}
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
          <h1>Opportunities</h1>
          <p>Explore campus roles and take your next step.</p>
        </div>
        {admin && (
          <Button onClick={onPost}>
            <Plus size={17} /> New opportunity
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
          {visible.map((job, i) => (
            <JobCard
              key={job.id}
              job={job}
              index={i}
              onApply={onApply}
              onAnalyze={onAnalyze}
              admin={admin}
            />
          ))}
        </div>
      ) : (
        <Empty
          title="No matching opportunities"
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
          <p>
            {admin
              ? "Review students and update their recruitment stage."
              : "Track each role from application to offer."}
          </p>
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
                        <CompanyIcon company={a.company} index={a.job_id} />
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
          <div className="eyebrow">
            <Sparkles size={15} /> AI CAREER TOOLS
          </div>
          <h1>Resume match</h1>
          <p>
            Find relevant skills, identify gaps, and prepare for your chosen
            role.
          </p>
        </div>
        <Badge tone="green">Explainable insights</Badge>
      </div>
      <div className="analyzer-grid">
        <section className="panel">
          <h2>Analyze your fit</h2>
          <p className="muted">
            Your resume stays in the application. The optional AI receives only
            the role and calculated skill gaps.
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
              Request optional AI-generated preparation advice (if configured)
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
                <Badge tone="green">Skill-based</Badge>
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
                  <h3>
                    {result.score >= 75
                      ? "Strong skill coverage"
                      : result.score >= 45
                        ? "Room to grow"
                        : "Build foundational skills"}
                  </h3>
                  <p className="muted">
                    A preparation estimate, not an ATS or hiring prediction.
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
              <h3>Skills to improve</h3>
              <div className="skills missing-skills">
                {result.missing.length ? (
                  result.missing.map((s) => <span key={s}>{s}</span>)
                ) : (
                  <p className="muted">All listed skills matched.</p>
                )}
              </div>
              <h3>Recommended actions</h3>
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
              <span className="feature-icon">
                <Sparkles size={30} />
              </span>
              <h2>Your insights will appear here</h2>
              <p>
                Select a role and enter resume text to see your match, missing
                skills, and practice questions.
              </p>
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
            detail="Your previous results will appear here."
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
          <p>Keep your academic details and resume up to date.</p>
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
          <h1>Post an opportunity</h1>
          <p>Publish a role with clear eligibility requirements.</p>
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
            {busy ? "Publishing…" : "Publish opportunity"}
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
    [fetching, setFetching] = useState(false);
  const notify = (message, type = "error") => setToast({ message, type });
  async function refresh() {
    setFetching(true);
    try {
      const [a, b, c] = await Promise.all([
        api("/jobs"),
        api("/applications"),
        api("/stats"),
      ]);
      setJobs(a.jobs);
      setApps(b.applications);
      setStats(c);
    } catch (err) {
      notify(err.message);
    } finally {
      setFetching(false);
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
      setUser(null);
      setPage("dashboard");
      setJobs([]);
      setApps([]);
      setStats(null);
      setPendingJob(null);
      setSelected(null);
    } catch (e) {
      notify(e.message);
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
    ["dashboard", "Overview", LayoutDashboard],
    ["jobs", "Opportunities", BriefcaseBusiness],
    ["applications", admin ? "Applications" : "My applications", ClipboardList],
    ...(admin
      ? [["post", "Post opportunity", Plus]]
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
        <div className="workspace-label">WORKSPACE</div>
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
              {page === id && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="side-note">
            <GraduationCap size={21} />
            <strong>Placement season</strong>
            <small>Keep your next step in focus.</small>
          </div>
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
            <span>Workspace</span>
            <ChevronRight size={16} />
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
            <Badge tone="green">
              {admin ? "Coordinator" : "Student"} portal
            </Badge>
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
                notify("Opportunity published", "success");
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
            <p>
              Confirm to submit your application using your current student
              profile.
            </p>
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
