import "dotenv/config";
import {
  connectDb,
  configuredDataDir,
  seedDemo,
  seedSampleJobs,
} from "./db.js";
import { resolve } from "node:path";
import { createApp } from "./app.js";

const production = process.env.NODE_ENV === "production";
const memory = process.argv.includes("--memory");
if (
  production &&
  (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)
)
  throw Error("Set a strong JWT_SECRET for production");
if (production && memory)
  throw Error("In-memory demo mode is not supported in production");
const portfolio = production && process.env.PORTFOLIO_MODE === "true";
const demo = !production && process.env.DEMO_MODE !== "false";
if (portfolio && !process.env.DATABASE_URL)
  throw Error("Configure DATABASE_URL for persistent portfolio hosting");
const dataDir = configuredDataDir();

let db;
try {
  db = await connectDb({ memory, dataDir });
  if (demo) await seedDemo(db);
  if (portfolio) await seedSampleJobs(db, { portfolio: true });
} catch (error) {
  console.error(
    "CampusHire database failed to start:",
    error?.message || error,
  );
  if (!production && !memory) {
    console.error(
      "Try npm run dev:memory for temporary demo data, or configure PGLITE_DATA_DIR outside synced folders / DATABASE_URL for persistent storage.",
    );
  }
  if (db) await db.close().catch(() => {});
  process.exit(1);
}

if (memory)
  console.log("Using in-memory PostgreSQL: data resets when the server stops.");
else if (process.env.DATABASE_URL)
  console.log("Using external PostgreSQL server.");
else console.log("Using persistent PostgreSQL:", resolve(dataDir));
const server = createApp(db, { demo, portfolio }).listen(
  process.env.PORT || 3001,
  () => console.log("CampusHire API ready"),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () =>
    server.close(async () => {
      await db.close();
      process.exit(0);
    }),
  );
