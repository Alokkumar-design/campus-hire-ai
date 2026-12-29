import express from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomBytes, randomUUID } from "node:crypto";
import path from "node:path";
import { existsSync } from "node:fs";
import { analyzeResume, eligible } from "./matching.js";
import { enhance } from "./ai.js";
const BRANCHES = ["CSE", "IT", "ECE", "EE", "ME", "CE"];
const STATUSES = ["Applied", "Shortlisted", "Interview", "Offered", "Rejected"];
const publicUser = ({ password_hash, ...user }) => user;
const hasText = (value, max = 200, min = 1) =>
  typeof value === "string" &&
  value.trim().length >= min &&
  value.length <= max;
const emailOk = (email) =>
  hasText(email, 254) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const numberOk = (n, min, max) =>
  typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;
const idOk = (id) =>
  /^\d+$/.test(id) && Number(id) > 0 && Number(id) <= 2147483647;
export function createApp(
  db,
  {
    secret = process.env.JWT_SECRET || randomBytes(32).toString("hex"),
    production = process.env.NODE_ENV === "production",
    demo = false,
    portfolio = false,
    trustProxy = process.env.TRUST_PROXY === "1" ? 1 : false,
  } = {},
) {
  const app = express();
  app.disable("x-powered-by");
  // Enable only behind a trusted single-hop hosting proxy.
  app.set("trust proxy", trustProxy);
  app.use(helmet());
  app.use(express.json({ limit: "64kb" }));
  app.use(cookieParser());
  // Reject browser cross-origin mutations. Vite preserves the original Host header.
  app.use("/api", (req, res, next) => {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      const origin = req.get("origin");
      const fetchSite = req.get("sec-fetch-site");
      if (
        fetchSite === "cross-site" ||
        (origin &&
          ![req.get("host"), req.get("x-forwarded-host")]
            .filter(Boolean)
            .some((host) => {
              try {
                return new URL(origin).host === host;
              } catch {
                return false;
              }
            }))
      )
        return res.status(403).json({ error: "Cross-origin request blocked" });
    }
    next();
  });
  const one = async (sql, values = []) => (await db.query(sql, values)).rows[0];
  const all = async (sql, values = []) => (await db.query(sql, values)).rows;
  const auth = async (req, res, next) => {
    try {
      const { sub } = jwt.verify(req.cookies.session || "", secret, {
        algorithms: ["HS256"],
      });
      req.user = await one("SELECT * FROM users WHERE id=$1", [sub]);
      if (!req.user) throw Error();
      next();
    } catch {
      res.status(401).json({ error: "Please sign in" });
    }
  };
  const role = (expected) => (req, res, next) =>
    req.user.role === expected
      ? next()
      : res.status(403).json({ error: "You do not have permission" });
  const session = (res, user) => {
    res.cookie(
      "session",
      jwt.sign({ sub: String(user.id) }, secret, {
        algorithm: "HS256",
        expiresIn: "8h",
      }),
      {
        httpOnly: true,
        secure: production,
        sameSite: "lax",
        maxAge: 8 * 3600000,
        path: "/",
      },
    );
    res.json({ user: publicUser(user) });
  };
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many attempts. Try again later." },
  });
  app.get("/api/health", (req, res) => res.json({ ok: true }));
  app.get("/api/config", (req, res) => res.json({ demo, portfolio }));
  // Each public demo visitor gets a separate, disposable student account.
  // No shared password or public coordinator access.
  app.post("/api/guest", limiter, async (req, res) => {
    if (!portfolio)
      return res.status(404).json({ error: "Guest access is disabled" });
    await db.query(
      "DELETE FROM users WHERE role='student' AND email LIKE 'guest+%@campushire.demo' AND created_at < NOW() - INTERVAL '1 day'",
    );
    const guest = await one(
      "INSERT INTO users(name,email,password_hash,role,branch,cgpa,resume) VALUES($1,$2,$3,'student','CSE',8.5,$4) RETURNING *",
      [
        "Guest Student",
        "guest+" + randomUUID() + "@campushire.demo",
        await bcrypt.hash(randomBytes(32).toString("hex"), 12),
        "B.Tech CSE student. Built web applications with JavaScript, React, Node.js and REST APIs. Comfortable with C++, Git, SQL and data structures.",
      ],
    );
    session(res, guest);
  });
  app.post("/api/register", limiter, async (req, res) => {
    if (portfolio)
      return res
        .status(403)
        .json({
          error: "Use the guest demo instead of real personal information",
        });
    const { name, email, password, branch, cgpa } = req.body || {};
    if (
      !hasText(name, 100, 2) ||
      !emailOk(email) ||
      email.trim().toLowerCase().endsWith("@campushire.demo") ||
      !hasText(password, 72, 8) ||
      Buffer.byteLength(password) > 72 ||
      !BRANCHES.includes(branch) ||
      !numberOk(cgpa, 0, 10)
    )
      return res.status(400).json({
        error:
          "Enter a valid name, email, password (8–72 bytes), branch and CGPA",
      });
    try {
      const user = await one(
        "INSERT INTO users(name,email,password_hash,role,branch,cgpa) VALUES($1,$2,$3,$4,$5,$6) RETURNING *",
        [
          name.trim(),
          email.toLowerCase().trim(),
          await bcrypt.hash(password, 12),
          "student",
          branch,
          cgpa,
        ],
      );
      session(res, user);
    } catch (e) {
      if (e.code === "23505")
        return res.status(409).json({ error: "Email already registered" });
      throw e;
    }
  });
  app.post("/api/login", limiter, async (req, res) => {
    const { email, password } = req.body || {};
    if (
      !emailOk(email) ||
      !hasText(password, 72) ||
      Buffer.byteLength(password) > 72
    )
      return res.status(400).json({ error: "Enter valid credentials" });
    const user = await one("SELECT * FROM users WHERE email=$1", [
      email.toLowerCase().trim(),
    ]);
    if (!user || !(await bcrypt.compare(password, user.password_hash)))
      return res.status(401).json({ error: "Incorrect email or password" });
    session(res, user);
  });
  app.post("/api/logout", (req, res) => {
    res.clearCookie("session", {
      path: "/",
      httpOnly: true,
      secure: production,
      sameSite: "lax",
    });
    res.json({ ok: true });
  });
  app.get("/api/me", auth, (req, res) =>
    res.json({ user: publicUser(req.user) }),
  );
  app.put("/api/profile", auth, role("student"), async (req, res) => {
    const { name, branch, cgpa, resume } = req.body || {};
    if (
      !hasText(name, 100, 2) ||
      !BRANCHES.includes(branch) ||
      !numberOk(cgpa, 0, 10) ||
      typeof resume !== "string" ||
      resume.length > 12000
    )
      return res.status(400).json({ error: "Invalid profile details" });
    const user = await one(
      "UPDATE users SET name=$1,branch=$2,cgpa=$3,resume=$4 WHERE id=$5 RETURNING *",
      [name.trim(), branch, cgpa, resume, req.user.id],
    );
    res.json({ user: publicUser(user) });
  });
  app.get("/api/jobs", auth, async (req, res) => {
    const jobs = await all(
      "SELECT * FROM jobs ORDER BY created_at DESC,id DESC",
    );
    const applications =
      req.user.role === "student"
        ? await all("SELECT job_id,status FROM applications WHERE user_id=$1", [
            req.user.id,
          ])
        : [];
    res.json({
      jobs: jobs.map((job) => ({
        ...job,
        eligibility:
          req.user.role === "student" ? eligible(req.user, job) : null,
        application:
          applications.find((a) => a.job_id === job.id)?.status || null,
      })),
    });
  });
  app.post("/api/jobs", auth, role("admin"), async (req, res) => {
    const {
      company,
      title,
      location,
      salary,
      description,
      skills,
      min_cgpa,
      branches,
      deadline,
    } = req.body || {};
    if (
      ![company, title, location, salary].every((v) => hasText(v, 120)) ||
      !hasText(description, 5000, 10) ||
      !Array.isArray(skills) ||
      !skills.length ||
      skills.length > 30 ||
      !skills.every((s) => hasText(s, 60)) ||
      !numberOk(min_cgpa, 0, 10) ||
      !Array.isArray(branches) ||
      !branches.length ||
      !branches.every((b) => BRANCHES.includes(b)) ||
      typeof deadline !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(deadline) ||
      Number.isNaN(Date.parse(deadline)) ||
      new Date(deadline).toISOString().slice(0, 10) !== deadline ||
      deadline < new Date().toISOString().slice(0, 10)
    )
      return res.status(400).json({
        error: "Check job details, skills, eligibility and future deadline",
      });
    const job = await one(
      "INSERT INTO jobs(company,title,location,salary,description,skills,min_cgpa,branches,deadline) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *",
      [
        company,
        title,
        location,
        salary,
        description,
        [...new Set(skills.map((s) => s.trim()))],
        min_cgpa,
        [...new Set(branches)],
        deadline,
      ],
    );
    res.status(201).json({ job });
  });
  app.post("/api/jobs/:id/apply", auth, role("student"), async (req, res) => {
    if (!idOk(req.params.id))
      return res.status(400).json({ error: "Invalid job ID" });
    const job = await one("SELECT * FROM jobs WHERE id=$1", [req.params.id]);
    if (!job) return res.status(404).json({ error: "Job not found" });
    if (!eligible(req.user, job).allowed)
      return res
        .status(403)
        .json({ error: "You are not eligible for this opportunity" });
    try {
      const application = await one(
        "INSERT INTO applications(user_id,job_id) VALUES($1,$2) RETURNING *",
        [req.user.id, job.id],
      );
      res.status(201).json({ application });
    } catch (e) {
      if (e.code === "23505")
        return res.status(409).json({ error: "You have already applied" });
      throw e;
    }
  });
  app.get("/api/applications", auth, async (req, res) => {
    const admin = req.user.role === "admin";
    res.json({
      applications: await all(
        `SELECT a.id,a.status,a.created_at,a.job_id,j.company,j.title,j.location,u.name AS student,u.branch,u.cgpa FROM applications a JOIN jobs j ON j.id=a.job_id JOIN users u ON u.id=a.user_id ${admin ? "" : "WHERE a.user_id=$1"} ORDER BY a.created_at DESC`,
        admin ? [] : [req.user.id],
      ),
    });
  });
  app.patch("/api/applications/:id", auth, role("admin"), async (req, res) => {
    if (!idOk(req.params.id) || !STATUSES.includes(req.body?.status))
      return res.status(400).json({ error: "Invalid application or status" });
    const row = await one(
      "UPDATE applications SET status=$1 WHERE id=$2 RETURNING *",
      [req.body?.status, req.params.id],
    );
    row
      ? res.json({ application: row })
      : res.status(404).json({ error: "Application not found" });
  });
  app.post(
    "/api/analyze",
    auth,
    role("student"),
    rateLimit({
      windowMs: 60 * 1000,
      limit: 12,
      message: { error: "Please wait before analyzing again" },
    }),
    async (req, res) => {
      const { jobId, resume, useAI } = req.body || {};
      if (!idOk(String(jobId)) || !hasText(resume, 12000, 20))
        return res.status(400).json({
          error: "Select a job and enter at least 20 characters of resume text",
        });
      const job = await one("SELECT * FROM jobs WHERE id=$1", [jobId]);
      if (!job) return res.status(404).json({ error: "Job not found" });
      let result = analyzeResume(resume, job);
      if (useAI === true) result = await enhance(result, job);
      const analysis = await one(
        "INSERT INTO analyses(user_id,job_id,result) VALUES($1,$2,$3) RETURNING *",
        [req.user.id, job.id, JSON.stringify(result)],
      );
      res.json({ analysis });
    },
  );
  app.get("/api/analyses", auth, role("student"), async (req, res) =>
    res.json({
      analyses: await all(
        "SELECT a.*,j.company,j.title FROM analyses a LEFT JOIN jobs j ON j.id=a.job_id WHERE a.user_id=$1 ORDER BY a.created_at DESC",
        [req.user.id],
      ),
    }),
  );
  app.get("/api/stats", auth, async (req, res) => {
    const admin = req.user.role === "admin";
    const applications = await all(
      "SELECT status,COUNT(*)::int AS count FROM applications " +
        (admin ? "" : "WHERE user_id=$1 ") +
        "GROUP BY status",
      admin ? [] : [req.user.id],
    );
    const jobs = await one(
      "SELECT COUNT(*)::int AS count FROM jobs WHERE deadline>=CURRENT_DATE",
    );
    const students = admin
      ? await one(
          "SELECT COUNT(*)::int AS count FROM users WHERE role='student'",
        )
      : null;
    res.json({ jobs: jobs.count, applications, students: students?.count });
  });
  app.use("/api", (req, res) =>
    res.status(404).json({ error: "Endpoint not found" }),
  );
  const dist = path.resolve("dist");
  if (existsSync(dist)) {
    app.use(express.static(dist));
    app.get("/{*splat}", (req, res) =>
      res.sendFile(path.join(dist, "index.html")),
    );
  }
  app.use((err, req, res, next) => {
    console.error(err.message);
    res.status(err.status === 413 ? 413 : err.status === 400 ? 400 : 500).json({
      error:
        err.status === 413
          ? "Request too large"
          : err.status === 400
            ? "Invalid request"
            : "Something went wrong",
    });
  });
  return app;
}
