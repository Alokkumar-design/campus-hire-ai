import "dotenv/config";
import { connectDb, seedDemo } from "./db.js";
import { createApp } from "./app.js";
const production = process.env.NODE_ENV === "production";
if (
  production &&
  (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)
)
  throw Error("Set a strong JWT_SECRET for production");
const demo = !production && process.env.DEMO_MODE !== "false";
const db = await connectDb();
if (demo) await seedDemo(db);
const server = createApp(db, { demo }).listen(process.env.PORT || 3001, () =>
  console.log("CampusHire API ready"),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () =>
    server.close(async () => {
      await db.close();
      process.exit(0);
    }),
  );
