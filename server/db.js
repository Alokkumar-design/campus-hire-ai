import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { mkdir } from "node:fs/promises";
import { dirname, resolve, win32 } from "node:path";
import bcrypt from "bcryptjs";

// Keep persistent Windows data out of OneDrive-synced project folders.
export function defaultDataDir({
  platform = process.platform,
  localAppData = process.env.LOCALAPPDATA,
} = {}) {
  if (platform === "win32" && localAppData) {
    return win32.join(localAppData, "CampusHireAI", "postgres");
  }
  return "./.data/postgres";
}

export function configuredDataDir() {
  return process.env.PGLITE_DATA_DIR || defaultDataDir();
}

export async function connectDb({
  url = process.env.DATABASE_URL,
  memory = false,
  dataDir = configuredDataDir(),
} = {}) {
  let db;
  if (url && !memory) {
    const pool = new pg.Pool({ connectionString: url });
    db = {
      query: (...args) => pool.query(...args),
      close: () => pool.end(),
      transaction: async (run) => {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          const result = await run(client);
          await client.query("COMMIT");
          return result;
        } catch (err) {
          await client.query("ROLLBACK");
          throw err;
        } finally {
          client.release();
        }
      },
    };
  } else {
    // Resolve the configured path so the database can live outside synced folders.
    if (!memory) await mkdir(dirname(resolve(dataDir)), { recursive: true });
    const embedded = await PGlite.create(memory ? undefined : resolve(dataDir));
    db = {
      query: (...args) => embedded.query(...args),
      close: () => embedded.close(),
      transaction: (run) => embedded.transaction(run),
    };
  }
  await db.query(`CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('student','admin')),
    branch TEXT NOT NULL DEFAULT '', cgpa NUMERIC(4,2) NOT NULL DEFAULT 0 CHECK(cgpa BETWEEN 0 AND 10),
    resume TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ DEFAULT NOW()
  )`);
  await db.query(`CREATE TABLE IF NOT EXISTS jobs (
    id SERIAL PRIMARY KEY, company TEXT NOT NULL, title TEXT NOT NULL, location TEXT NOT NULL,
    salary TEXT NOT NULL, description TEXT NOT NULL, skills TEXT[] NOT NULL,
    min_cgpa NUMERIC(4,2) NOT NULL CHECK(min_cgpa BETWEEN 0 AND 10),
    branches TEXT[] NOT NULL, deadline DATE NOT NULL, created_at TIMESTAMPTZ DEFAULT NOW()
  )`);
  await db.query(`CREATE TABLE IF NOT EXISTS applications (
    id SERIAL PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'Applied' CHECK(status IN ('Applied','Shortlisted','Interview','Offered','Rejected')),
    created_at TIMESTAMPTZ DEFAULT NOW(), UNIQUE(user_id,job_id)
  )`);
  await db.query(`CREATE TABLE IF NOT EXISTS analyses (
    id SERIAL PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id INTEGER REFERENCES jobs(id) ON DELETE SET NULL,
    result JSONB NOT NULL, created_at TIMESTAMPTZ DEFAULT NOW()
  )`);
  // Existing installations retain their data; NULL identifies the normal workspace.
  await db.query(`CREATE TABLE IF NOT EXISTS demo_workspaces (
    id UUID PRIMARY KEY, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await db.query(
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS demo_workspace UUID REFERENCES demo_workspaces(id) ON DELETE CASCADE",
  );
  await db.query(
    "ALTER TABLE jobs ADD COLUMN IF NOT EXISTS demo_workspace UUID REFERENCES demo_workspaces(id) ON DELETE CASCADE",
  );
  await db.query(
    "CREATE INDEX IF NOT EXISTS users_demo_workspace_idx ON users(demo_workspace)",
  );
  await db.query(
    "CREATE INDEX IF NOT EXISTS jobs_demo_workspace_idx ON jobs(demo_workspace)",
  );
  return db;
}
export async function seedDemo(db) {
  const password = await bcrypt.hash("CampusDemo123!", 12);
  await db.query(
    `INSERT INTO users(name,email,password_hash,role,branch,cgpa,resume) VALUES
    ('Alex Sharma','student@campushire.demo',$1,'student','CSE',9.34,'B.Tech CSE student. Experience with C++, Python, SQL, Git, data structures, REST APIs and React. Built a college project with JavaScript.'),
    ('Placement Coordinator','admin@campushire.demo',$1,'admin','',0,'')
    ON CONFLICT(email) DO NOTHING`,
    [password],
  );
  await seedSampleJobs(db);
}

// Public portfolio hosting needs fictional opportunities, not shared credentials.
export async function seedSampleJobs(
  db,
  { portfolio = false, workspace = null } = {},
) {
  const { rows } = await db.query(
    "SELECT id FROM jobs WHERE demo_workspace IS NOT DISTINCT FROM $1::uuid ORDER BY id",
    [workspace],
  );
  if (rows.length) return rows;
  const deadline = new Date(Date.now() + (portfolio ? 365 : 30) * 86400000)
    .toISOString()
    .slice(0, 10);
  const jobs = [
    [
      "Northstar Labs",
      "Software Development Engineer",
      "Bengaluru",
      "12–16 LPA",
      "Build reliable web services, collaborate with engineers, and solve data structure problems.",
      ["C++", "DSA", "SQL", "Git", "REST APIs"],
      7.5,
      ["CSE", "IT", "ECE"],
    ],
    [
      "PixelWorks",
      "Frontend Developer",
      "Remote",
      "8–12 LPA",
      "Develop accessible React interfaces, integrate APIs, and test responsive applications.",
      ["JavaScript", "React", "CSS", "Git", "REST APIs"],
      7,
      ["CSE", "IT"],
    ],
    [
      "CloudBridge",
      "Backend Engineer",
      "Hyderabad",
      "10–14 LPA",
      "Design backend APIs and relational database schemas. Work with containers and caching.",
      ["Node.js", "Express", "PostgreSQL", "Docker", "Redis"],
      8,
      ["CSE", "IT", "ECE"],
    ],
    [
      "DataCove",
      "Data Analyst",
      "Pune",
      "7–10 LPA",
      "Analyze datasets, build dashboards and communicate actionable insights.",
      ["Python", "SQL", "Excel", "Statistics", "Pandas"],
      7,
      ["CSE", "IT", "ECE", "EE", "ME", "CE"],
    ],
    [
      "Orbit Systems",
      "Associate Engineer",
      "Gurugram",
      "9–13 LPA",
      "Write maintainable software, troubleshoot systems and document technical designs.",
      ["Java", "DSA", "Git", "Linux"],
      8.5,
      ["CSE", "IT", "ECE"],
    ],
    [
      "Greenfield Tech",
      "Full Stack Engineer",
      "Bengaluru",
      "11–15 LPA",
      "Implement full-stack features with secure authentication and automated tests.",
      ["React", "Node.js", "Express", "PostgreSQL", "Testing"],
      7.5,
      ["CSE", "IT"],
    ],
  ];
  const created = [];
  for (const j of jobs) {
    const result = await db.query(
      `INSERT INTO jobs(company,title,location,salary,description,skills,min_cgpa,branches,deadline,demo_workspace)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [...j, deadline, workspace],
    );
    created.push(result.rows[0]);
  }
  return created;
}
