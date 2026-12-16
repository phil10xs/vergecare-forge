import Resolver from "@forge/resolver";
import { fetchInspection } from "./vergecare.js";
import {
  createIssuesForInspection,
  getStoredIssues,
  listProjects,
  searchOpenMaintenance,
} from "./jira.js";

const resolver = new Resolver();

function apiBase() {
  const base = (process.env.VERGECARE_API_BASE || "").trim().replace(/\/$/, "");
  if (!base) {
    throw new Error(
      "VergeCare API is not configured. Set VERGECARE_API_BASE with `forge variables set`."
    );
  }
  return base;
}

/** Public config for the frontend: API host only, no secrets. */
resolver.define("getConfig", async () => ({ apiBase: apiBase() }));

/**
 * Mint a short-lived browser grant from the API. The master token stays in
 * this resolver; the frontend uses the grant for uploads and submissions.
 */
resolver.define("getGrant", async () => {
  const token = (process.env.VERGECARE_API_TOKEN || "").trim();
  if (!token) {
    throw new Error(
      "VergeCare API is not configured. Set VERGECARE_API_TOKEN with `forge variables set`."
    );
  }
  const response = await fetch(`${apiBase()}/api/grants`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(`Grant request failed (${response.status}).`);
  }
  return response.json();
});

resolver.define("getProjects", async () => ({ projects: await listProjects() }));

resolver.define("createIssues", async ({ payload }) => {
  const { inspectionId, projectKey } = payload ?? {};
  if (!inspectionId || !projectKey) throw new Error("Inspection and project are required.");
  return createIssuesForInspection({ inspectionId, projectKey });
});

resolver.define("getCreatedIssues", async ({ payload }) => {
  const { inspectionId } = payload ?? {};
  if (!inspectionId) throw new Error("Inspection is required.");
  return { issues: await getStoredIssues(inspectionId) };
});

export const handler = resolver.getDefinitions();

// --- Rovo actions (small JSON, safe for agent context) ---

function excerpt(text, max = 400) {
  const clean = (text || "").trim();
  return clean.length > max ? `${clean.slice(0, max)} …` : clean;
}

export async function getInspectionDetails(payload) {
  const inspection = await fetchInspection(payload?.inspectionId);
  const done = inspection.checklist.filter((i) => i.checked).length;
  return {
    id: inspection.id,
    title: inspection.title,
    summary: inspection.summary ?? null,
    status: inspection.status,
    trade: inspection.trade,
    severity: inspection.severity,
    snagChecklist: `${done}/${inspection.checklist.length} checks complete`,
    defects: inspection.defects.map((d) => ({
      trade: d.trade,
      description: excerpt(d.description),
      transcript: excerpt(d.transcript, 200),
      markedAreas: (d.regions || []).map((r) => r.label),
    })),
  };
}

export async function listOpenMaintenance(payload) {
  const issues = await searchOpenMaintenance(payload?.projectKey);
  return {
    count: issues.length,
    issues: issues.map((i) => ({
      key: i.key,
      summary: i.summary,
      status: i.status,
      priority: i.priority,
    })),
  };
}

export async function createMaintenanceIssues(payload) {
  const { inspectionId, projectKey } = payload ?? {};
  if (!inspectionId) throw new Error("Ask the user for the inspection ID first.");
  if (!projectKey) throw new Error("Ask the user for the Jira project key first.");
  const result = await createIssuesForInspection({ inspectionId, projectKey });
  return {
    projectKey: result.projectKey,
    created: result.issues.map((i) => ({ key: i.key, url: i.url, alreadyExisted: i.existing === true })),
  };
}
