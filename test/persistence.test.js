import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { connectDb, defaultDataDir, seedDemo } from "../server/db.js";

test("Windows uses local app data outside the synced project folder", () => {
  assert.equal(
    defaultDataDir({
      platform: "win32",
      localAppData: "C:\\Users\\Student\\AppData\\Local",
    }),
    "C:\\Users\\Student\\AppData\\Local\\CampusHireAI\\postgres",
  );
  assert.equal(
    defaultDataDir({ platform: "linux", localAppData: "/tmp" }),
    "./.data/postgres",
  );
});

test("student applications survive closing and reopening a persistent database", async () => {
  const temp = await mkdtemp(join(tmpdir(), "campushire-persistence-"));
  const dataDir = join(temp, "postgres");
  let db;
  try {
    db = await connectDb({ url: "", dataDir });
    await seedDemo(db);
    const student = (
      await db.query("SELECT id FROM users WHERE role='student' LIMIT 1")
    ).rows[0];
    const job = (await db.query("SELECT id FROM jobs ORDER BY id LIMIT 1"))
      .rows[0];
    await db.query("INSERT INTO applications(user_id, job_id) VALUES($1, $2)", [
      student.id,
      job.id,
    ]);
    await db.close();
    db = undefined;

    db = await connectDb({ url: "", dataDir });
    const { rows } = await db.query(
      "SELECT user_id, job_id, status FROM applications",
    );
    assert.deepEqual(rows, [
      { user_id: student.id, job_id: job.id, status: "Applied" },
    ]);
  } finally {
    if (db) await db.close();
    await rm(temp, { recursive: true, force: true });
  }
});
