import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { connectDb, seedSampleJobs } from "../server/db.js";
import { createApp } from "../server/app.js";

test("public portfolio guests use isolated student accounts, never shared admin credentials", async (t) => {
  const db = await connectDb({ memory: true });
  await seedSampleJobs(db, { portfolio: true });
  await seedSampleJobs(db, { portfolio: true });
  assert.equal(
    (await db.query("SELECT COUNT(*)::int AS count FROM jobs")).rows[0].count,
    6,
  );
  assert.equal(
    (await db.query("SELECT COUNT(*)::int AS count FROM users")).rows[0].count,
    0,
  );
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
  assert.deepEqual((await request("/config")).data, {
    demo: false,
    portfolio: true,
  });
  const first = await request("/guest", { method: "POST" });
  const second = await request("/guest", { method: "POST" });
  assert.equal(first.status, 200);
  assert.equal(first.data.user.role, "student");
  assert.notEqual(first.data.user.id, second.data.user.id);
  assert.equal(first.data.user.password_hash, undefined);
  assert.match(first.cookie, /HttpOnly/i);
  assert.match(first.cookie, /Secure/i);
  const a = first.cookie.split(";")[0];
  const b = second.cookie.split(";")[0];
  const { data } = await request("/jobs", { cookie: a });
  const job = data.jobs.find((job) => job.eligibility.allowed);
  assert.ok(job);
  assert.equal(
    (await request("/jobs/" + job.id + "/apply", { method: "POST", cookie: a }))
      .status,
    201,
  );
  assert.equal(
    (await request("/applications", { cookie: b })).data.applications.length,
    0,
  );
  assert.equal(
    (await request("/jobs", { method: "POST", cookie: a, body: {} })).status,
    403,
  );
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
  await db.query(
    "UPDATE users SET created_at=NOW()-INTERVAL '2 days' WHERE id=$1",
    [first.data.user.id],
  );
  await request("/guest", { method: "POST" });
  assert.equal((await request("/me", { cookie: a })).status, 401);
  assert.equal((await request("/me", { cookie: b })).status, 200);
});
