import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import bcrypt from "bcryptjs";
import { connectDb, seedSampleJobs } from "../server/db.js";
import { createApp } from "../server/app.js";

test("public student and coordinator demos share only their own temporary workspace", async (t) => {
  const db = await connectDb({ memory: true });
  await seedSampleJobs(db, { portfolio: true });
  await seedSampleJobs(db, { portfolio: true });
  assert.equal(
    (await db.query("SELECT COUNT(*)::int AS count FROM jobs")).rows[0].count,
    6,
  );
  const globalJob = (await db.query("SELECT id FROM jobs ORDER BY id LIMIT 1"))
    .rows[0];
  const hash = await bcrypt.hash("PrivateTest123!", 4);
  const privateAdmin = (
    await db.query(
      "INSERT INTO users(name,email,password_hash,role) VALUES('Private Coordinator','private@example.com',$1,'admin') RETURNING id",
      [hash],
    )
  ).rows[0];
  const privateStudent = (
    await db.query(
      "INSERT INTO users(name,email,password_hash,role,branch,cgpa) VALUES('Private Student','private-student@example.com',$1,'student','CSE',9) RETURNING id",
      [hash],
    )
  ).rows[0];
  const privateApp = (
    await db.query(
      "INSERT INTO applications(user_id,job_id) VALUES($1,$2) RETURNING id",
      [privateStudent.id, globalJob.id],
    )
  ).rows[0];

  const server = createApp(db, { production: true, portfolio: true }).listen(
    0,
    "127.0.0.1",
  );
  await once(server, "listening");
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await db.close();
  });
  const base = "http://127.0.0.1:" + server.address().port + "/api";
  async function request(path, { method = "GET", cookie, body } = {}) {
    const response = await fetch(base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(cookie ? { Cookie: cookie } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return {
      status: response.status,
      data: await response.json(),
      cookie: response.headers.get("set-cookie"),
    };
  }
  const guest = (role) => request("/guest", { method: "POST", body: { role } });
  const cookieOf = (result) => result.cookie.split(";")[0];
  const switchRole = (cookie, role) =>
    request("/guest/switch", { method: "POST", cookie, body: { role } });
  const listJobs = async (cookie) =>
    (await request("/jobs", { cookie })).data.jobs;
  const listApps = async (cookie) =>
    (await request("/applications", { cookie })).data.applications;
  const apply = (cookie, id) =>
    request("/jobs/" + id + "/apply", { method: "POST", cookie });
  const changeStatus = (cookie, id) =>
    request("/applications/" + id, {
      method: "PATCH",
      cookie,
      body: { status: "Offered" },
    });

  assert.deepEqual((await request("/config")).data, {
    demo: false,
    portfolio: true,
  });
  assert.equal((await guest("superadmin")).status, 400);
  assert.equal((await switchRole(undefined, "admin")).status, 401);
  // The original no-body student entry point remains compatible.
  const first = await request("/guest", { method: "POST" });
  const second = await guest("admin");
  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.equal(first.data.user.role, "student");
  assert.equal(second.data.user.role, "admin");
  assert.equal(first.data.user.isDemo, true);
  assert.equal(second.data.user.isDemo, true);
  assert.equal(first.data.user.password_hash, undefined);
  assert.equal(second.data.user.demo_workspace, undefined);
  assert.match(first.cookie, /HttpOnly/i);
  assert.match(first.cookie, /Secure/i);
  const a = cookieOf(first),
    bAdmin = cookieOf(second);
  const aJobs = await listJobs(a);
  const bJobs = await listJobs(bAdmin);
  assert.equal(aJobs.length, 6);
  assert.equal(bJobs.length, 6);
  assert.ok(aJobs.every((job) => !bJobs.some((other) => job.id === other.id)));
  assert.ok(!aJobs.some((job) => job.id === globalJob.id));
  assert.equal((await listApps(bAdmin)).length, 4);
  assert.equal((await request("/stats", { cookie: bAdmin })).data.students, 5);

  const job = aJobs.find((job) => job.eligibility.allowed);
  const application = await apply(a, job.id);
  assert.equal(application.status, 201);
  assert.equal((await apply(a, bJobs[0].id)).status, 404);
  assert.equal((await apply(a, globalJob.id)).status, 404);
  assert.equal(
    (
      await request("/analyze", {
        method: "POST",
        cookie: a,
        body: {
          jobId: bJobs[0].id,
          resume: "Student with software engineering experience",
        },
      })
    ).status,
    404,
  );
  assert.equal(
    (await request("/jobs", { method: "POST", cookie: a, body: {} })).status,
    403,
  );
  assert.equal(
    (await changeStatus(a, application.data.application.id)).status,
    403,
  );

  const promoted = await switchRole(a, "admin");
  assert.equal(promoted.status, 200);
  const aAdmin = cookieOf(promoted);
  const ownApps = await listApps(aAdmin);
  assert.equal(ownApps.length, 5);
  assert.ok(ownApps.some((app) => app.id === application.data.application.id));
  assert.ok(
    !(await listApps(bAdmin)).some(
      (app) => app.id === application.data.application.id,
    ),
  );
  assert.equal(
    (await changeStatus(bAdmin, application.data.application.id)).status,
    404,
  );
  assert.equal((await changeStatus(bAdmin, privateApp.id)).status, 404);
  assert.equal(
    (await changeStatus(aAdmin, application.data.application.id)).status,
    200,
  );
  assert.equal((await request("/analyses", { cookie: aAdmin })).status, 403);
  const posted = await request("/jobs", {
    method: "POST",
    cookie: aAdmin,
    body: {
      company: "Demo Company",
      title: "Demo Engineer",
      location: "India",
      salary: "10 LPA",
      description: "Example role for the private demo.",
      skills: ["SQL"],
      min_cgpa: 7,
      branches: ["CSE"],
      deadline: "2099-12-31",
    },
  });
  assert.equal(posted.status, 201);
  const back = await switchRole(aAdmin, "student");
  assert.equal(back.data.user.id, first.data.user.id);
  assert.equal((await listApps(cookieOf(back)))[0].status, "Offered");
  assert.ok(
    (await listJobs(cookieOf(back))).some(
      (job) => job.id === posted.data.job.id,
    ),
  );
  assert.ok(
    !(await listJobs(bAdmin)).some((job) => job.id === posted.data.job.id),
  );

  const bStudent = await switchRole(bAdmin, "student");
  assert.equal(bStudent.data.user.role, "student");
  assert.equal((await listApps(cookieOf(bStudent))).length, 0);
  assert.equal(
    (await request("/register", { method: "POST", body: {} })).status,
    403,
  );
  assert.equal(
    (
      await request("/login", {
        method: "POST",
        body: { email: "admin@campushire.demo", password: "CampusDemo123!" },
      })
    ).status,
    401,
  );
  const realLogin = await request("/login", {
    method: "POST",
    body: { email: "private@example.com", password: "PrivateTest123!" },
  });
  assert.equal(realLogin.data.user.id, privateAdmin.id);
  const real = cookieOf(realLogin);
  assert.equal((await listApps(real)).length, 1);
  assert.equal((await listApps(real))[0].id, privateApp.id);
  assert.equal((await listJobs(real)).length, 6);
  assert.equal(
    (await changeStatus(real, application.data.application.id)).status,
    404,
  );
  assert.equal((await switchRole(real, "student")).status, 403);

  // Expired workspaces cannot be accessed even before cleanup, and cleanup cascades.
  const workspace = (
    await db.query("SELECT demo_workspace FROM users WHERE id=$1", [
      first.data.user.id,
    ])
  ).rows[0].demo_workspace;
  await db.query(
    "UPDATE demo_workspaces SET created_at=NOW()-INTERVAL '2 days' WHERE id=$1",
    [workspace],
  );
  assert.equal((await request("/me", { cookie: a })).status, 401);
  assert.equal((await request("/me", { cookie: aAdmin })).status, 401);
  assert.equal((await guest("student")).status, 200);
  assert.equal(
    (
      await db.query(
        "SELECT COUNT(*)::int AS count FROM users WHERE demo_workspace=$1",
        [workspace],
      )
    ).rows[0].count,
    0,
  );
  assert.equal(
    (
      await db.query(
        "SELECT COUNT(*)::int AS count FROM jobs WHERE demo_workspace=$1",
        [workspace],
      )
    ).rows[0].count,
    0,
  );
  assert.equal((await request("/me", { cookie: bAdmin })).status, 200);
});
