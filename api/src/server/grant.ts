import { createHmac, timingSafeEqual } from "crypto";

/**
 * Short-lived browser grants. The Forge resolver holds the master API token
 * and mints these (via POST /api/grants); the Custom UI frontend presents
 * one to call the inspection endpoints directly. This keeps long AI runs on
 * a plain browser fetch instead of a time-boxed Forge function, while the
 * master token never leaves server-side code.
 *
 * Format: v1.<expiryEpochSeconds>.<hexHmac>, keyed by VERGECARE_API_TOKEN.
 */
const GRANT_TTL_SECONDS = 15 * 60;

function secret(): string | null {
  return process.env.VERGECARE_API_TOKEN?.trim() || null;
}

function sign(message: string, key: string): string {
  return createHmac("sha256", key).update(message).digest("hex");
}

export function createGrant(): { grant: string; expiresAt: string } | null {
  const key = secret();
  if (!key) return null;
  const exp = Math.floor(Date.now() / 1000) + GRANT_TTL_SECONDS;
  const body = `v1.${exp}`;
  return {
    grant: `${body}.${sign(body, key)}`,
    expiresAt: new Date(exp * 1000).toISOString(),
  };
}

export function verifyGrant(grant: string): boolean {
  const key = secret();
  if (!key) return false;
  const parts = grant.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return false;
  const exp = Number(parts[1]);
  if (!Number.isInteger(exp) || exp * 1000 < Date.now()) return false;
  const expected = sign(`v1.${parts[1]}`, key);
  const a = Buffer.from(parts[2] ?? "");
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
