import { timingSafeEqual } from "crypto";
import { verifyGrant } from "./grant";

/**
 * Shared-token auth for Forge -> API calls. The token lives in the Forge
 * app's server-side resolver, never in the browser. Compare in constant
 * time to avoid leaking the token length through timing.
 */
export function isAuthorized(request: Request): boolean {
  const expected = process.env.VERGECARE_API_TOKEN?.trim();
  if (!expected) return false;
  const header = request.headers.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Browser-grant auth: the short-lived token the Forge resolver mints for
 * its frontend. Accepted as an `x-vergecare-grant` header or `?grant=`
 * query param (the Blob client handshake can only carry the latter).
 */
export function isGranted(request: Request): boolean {
  const header = request.headers.get("x-vergecare-grant")?.trim();
  if (header && verifyGrant(header)) return true;
  try {
    const grant = new URL(request.url).searchParams.get("grant")?.trim();
    return Boolean(grant && verifyGrant(grant));
  } catch {
    return false;
  }
}

/** Master token or a live browser grant. */
export function hasApiAccess(request: Request): boolean {
  return isAuthorized(request) || isGranted(request);
}
