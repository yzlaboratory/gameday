#!/usr/bin/env node

import { openDb, dbPath } from "./db.ts";
import { hashPassword, validatePassword } from "./auth.ts";
import type { AdminRow } from "./types.ts";

async function main(): Promise<void> {
  const [email, password] = process.argv.slice(2);
  if (!email || !password) {
    console.error("Usage: seed-admin <email> <password>");
    process.exit(1);
  }
  const policy = validatePassword(password);
  if (policy) {
    console.error(policy);
    process.exit(2);
  }
  const db = openDb(dbPath());
  const hash = await hashPassword(password);
  const now = new Date().toISOString();
  const existing = db
    .prepare("SELECT id FROM admins WHERE email = ?")
    .get(email.toLowerCase()) as Pick<AdminRow, "id"> | undefined;
  if (existing) {
    db.prepare(
      "UPDATE admins SET password_hash = ?, failed_attempts = 0, locked_until = NULL, updated_at = ? WHERE id = ?",
    ).run(hash, now, existing.id);
    console.log(`Updated admin ${email}`);
  } else {
    db.prepare(
      `INSERT INTO admins (email, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?)`,
    ).run(email.toLowerCase(), hash, now, now);
    console.log(`Created admin ${email}`);
  }
}

try {
  await main();
} catch (err: unknown) {
  console.error(err);
  process.exit(3);
}
