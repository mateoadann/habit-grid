import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { query } from "../src/db/connection.js";
import { createApp } from "../src/app.js";

let authCookie;

const TEST_JWT_SECRET = "test-secret-for-habit-grid";
const TEST_USER = { id: "user_test", username: "testuser" };

export async function createTestApp() {
  process.env.JWT_SECRET = TEST_JWT_SECRET;

  const app = await createApp();

  // Create test user
  const passwordHash = bcrypt.hashSync("testpass", 4);
  await query(
    "INSERT INTO users (id, username, password_hash) VALUES (?, ?, ?) ON CONFLICT (id) DO NOTHING",
    [TEST_USER.id, TEST_USER.username, passwordHash]
  );

  // Generate auth cookie
  const token = jwt.sign(TEST_USER, TEST_JWT_SECRET, { expiresIn: "1h" });
  authCookie = `token=${token}`;

  return app;
}

export function getAuthCookie() {
  return authCookie;
}

export async function cleanupTestDb() {
  // Clean up test data
  await query("DELETE FROM contributions WHERE habit_id IN (SELECT id FROM habits WHERE user_id = ?)", [TEST_USER.id]);
  await query("DELETE FROM habits WHERE user_id = ?", [TEST_USER.id]);
}
