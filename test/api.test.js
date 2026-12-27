import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { connectDb, seedDemo } from "../server/db.js";
import { createApp } from "../server/app.js";
test("full API journey, auth, role checks, duplicate prevention and private analysis history", async (t) => {
  const db = await connectDb({ memory: true });
  await seedDemo(db);
  const server = createApp(db, { demo: true }).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await db.close();
  });
  const base = "http://127.0.0.1:" + server.address().port + "/api";
  async function request(path, { method = "GET", body, cookie, origin } = {}) {
    const res = await fetch(base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(cookie ? { Cookie: cookie } : {}),
        ...(origin ? { Origin: origin } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return {
      status: res.status,
      data: await res.json(),
      cookie: res.headers.get("set-cookie")?.split(";")[0],
    };
  }
  const login = async (email) =>
    request("/login", {
      method: "POST",
      body: { email, password: "CampusDemo123!" },
    });
  assert.equal((await request("/jobs")).status, 401);
  const student = await login("student@campushire.demo"),
    admin = await login("admin@campushire.demo");
  assert.equal(student.status, 200);
  assert.equal(admin.status, 200);
  assert.equal(student.data.user.password_hash, undefined);
  const studentCookie = student.cookie,
    adminCookie = admin.cookie;
  const jobs = await request("/jobs", { cookie: studentCookie });
  assert.equal(jobs.status, 200);
  assert.ok(jobs.data.jobs.length >= 6);
  const job = jobs.data.jobs.find((j) => j.eligibility.allowed);
  assert.equal(
    (
      await request("/jobs", {
        method: "POST",
        cookie: studentCookie,
        body: {},
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await request("/jobs/" + job.id + "/apply", {
        method: "POST",
        cookie: studentCookie,
        origin: "https://evil.example",
      })
    ).status,
    403,
  );
  const applied = await request("/jobs/" + job.id + "/apply", {
    method: "POST",
    cookie: studentCookie,
  });
  assert.equal(applied.status, 201);
  assert.equal(
    (
      await request("/jobs/" + job.id + "/apply", {
        method: "POST",
        cookie: studentCookie,
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await request("/applications/" + applied.data.application.id, {
        method: "PATCH",
        cookie: studentCookie,
        body: { status: "Offered" },
      })
    ).status,
    403,
  );
  const changed = await request(
    "/applications/" + applied.data.application.id,
    { method: "PATCH", cookie: adminCookie, body: { status: "Shortlisted" } },
  );
  assert.equal(changed.status, 200);
  const applications = await request("/applications", {
    cookie: studentCookie,
  });
  assert.equal(applications.data.applications[0].status, "Shortlisted");
  const analysis = await request("/analyze", {
    method: "POST",
    cookie: studentCookie,
    body: {
      jobId: job.id,
      resume: "Experienced in React, C++, SQL and REST APIs.",
    },
  });
  assert.equal(analysis.status, 200);
  assert.ok(analysis.data.analysis.result.score >= 0);
  assert.ok(analysis.data.analysis.result.score <= 100);
  const history = await request("/analyses", { cookie: studentCookie });
  assert.equal(history.data.analyses.length, 1);
  const registered = await request("/register", {
    method: "POST",
    body: {
      name: "New Student",
      email: "new@example.com",
      password: "ValidPass123",
      branch: "ME",
      cgpa: 4,
      role: "admin",
    },
  });
  assert.equal(registered.status, 200);
  assert.equal(registered.data.user.role, "student");
  assert.equal(
    (await request("/analyses", { cookie: registered.cookie })).data.analyses
      .length,
    0,
  );
  assert.equal(
    (
      await request("/jobs/" + job.id + "/apply", {
        method: "POST",
        cookie: registered.cookie,
      })
    ).status,
    403,
  );
  assert.equal(
    (await request("/analyses", { cookie: adminCookie })).status,
    403,
  );
  const post = await request("/jobs", {
    method: "POST",
    cookie: adminCookie,
    body: {
      company: "Test Corp",
      title: "Engineer",
      location: "India",
      salary: "10 LPA",
      description: "Build secure applications.",
      skills: ["SQL"],
      min_cgpa: 7,
      branches: ["CSE"],
      deadline: "2099-12-31",
    },
  });
  assert.equal(post.status, 201);
  const stats = await request("/stats", { cookie: adminCookie });
  assert.equal(stats.data.students, 2);
});
