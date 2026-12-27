import "dotenv/config";
import { connectDb } from "./db.js";
import bcrypt from "bcryptjs";
const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (
  !ADMIN_EMAIL ||
  !ADMIN_PASSWORD ||
  ADMIN_PASSWORD.length < 12 ||
  Buffer.byteLength(ADMIN_PASSWORD) > 72
)
  throw Error(
    "Set ADMIN_EMAIL and a strong ADMIN_PASSWORD (12–72 bytes) in your environment",
  );
const db = await connectDb();
try {
  const r = await db.query(
    "INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,'admin') ON CONFLICT(email) DO NOTHING RETURNING id",
    [
      "Placement Coordinator",
      ADMIN_EMAIL.trim().toLowerCase(),
      await bcrypt.hash(ADMIN_PASSWORD, 12),
    ],
  );
  console.log(
    r.rows.length
      ? "Coordinator created"
      : "Email already exists; no account changed",
  );
} finally {
  await db.close();
}
