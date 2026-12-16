/** Server-side VergeCare API client (master token, never the browser). */

export function apiBase() {
  const base = (process.env.VERGECARE_API_BASE || "").trim().replace(/\/$/, "");
  if (!base) throw new Error("VERGECARE_API_BASE is not configured.");
  return base;
}

function masterToken() {
  const token = (process.env.VERGECARE_API_TOKEN || "").trim();
  if (!token) throw new Error("VERGECARE_API_TOKEN is not configured.");
  return token;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Full inspection aggregate: defects, checklist, report. */
export async function fetchInspection(inspectionId) {
  if (!UUID.test(inspectionId || "")) throw new Error("Invalid inspection ID.");
  const response = await fetch(`${apiBase()}/api/submissions/${inspectionId}`, {
    headers: { Authorization: `Bearer ${masterToken()}` },
  });
  if (response.status === 404) throw new Error("Inspection not found.");
  if (!response.ok) throw new Error(`Inspection lookup failed (${response.status}).`);
  return response.json();
}
