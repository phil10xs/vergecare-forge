import api, { route, storage } from "@forge/api";
import {
  buildAdf,
  defectSummary,
  labelsFor,
  parseIssueSearch,
  parseIssueTypes,
  pickIssueType,
  priorityFor,
} from "./jira-pure.mjs";
import { apiBase, fetchInspection } from "./vergecare.js";

const MAP_KEY = (id) => `vc:issues:${id}`;

async function jiraJson(path, options = {}) {
  const response = await api.asApp().requestJira(path, {
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    ...options,
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  return { ok: response.ok, status: response.status, data, text };
}

function apiError(result, fallback) {
  const messages =
    result.data?.errorMessages ??
    (result.data?.message ? [result.data.message] : []);
  const detail = messages.length > 0 ? `: ${messages.join("; ")}` : "";
  return new Error(`${fallback} (${result.status})${detail}`);
}

/** Jira host for issue links, cached forever per install. */
export async function getBaseUrl() {
  const cached = await storage.get("vc:baseUrl");
  if (cached) return cached;
  const result = await jiraJson(route`/rest/api/3/serverInfo`);
  if (!result.ok || !result.data?.baseUrl) throw apiError(result, "Cannot reach Jira");
  await storage.set("vc:baseUrl", result.data.baseUrl);
  return result.data.baseUrl;
}

export async function listProjects() {
  const result = await jiraJson(route`/rest/api/3/project`);
  if (!result.ok) throw apiError(result, "Cannot list Jira projects");
  return (Array.isArray(result.data) ? result.data : [])
    .filter((p) => p && p.key)
    .map((p) => ({ key: p.key, name: p.name || p.key }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function checkProjectKey(projectKey) {
  const key = (projectKey || "").trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9_]{1,19}$/.test(key)) throw new Error("Invalid project key.");
  return key;
}

async function resolveIssueType(projectKey) {
  const result = await jiraJson(
    route`/rest/api/3/issue/createmeta/${projectKey}/issuetypes`
  );
  if (!result.ok) throw apiError(result, `Cannot read issue types for ${projectKey}`);
  const picked = pickIssueType(parseIssueTypes(result.data));
  if (!picked) throw new Error(`No creatable issue type in ${projectKey}.`);
  return picked;
}

function absoluteUrl(url) {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  return `${apiBase()}${url.startsWith("/") ? "" : "/"}${url}`;
}

async function addClipLink(issueKey, defect) {
  const url = absoluteUrl(defect.playbackUrl);
  if (!url) return;
  try {
    await jiraJson(route`/rest/api/3/issue/${issueKey}/remotelink`, {
      method: "POST",
      body: JSON.stringify({
        object: { url, title: `VergeCare inspection clip (${defect.kind})` },
      }),
    });
  } catch {
    // The description already links the clip; a failed remote link is cosmetic.
  }
}

async function createDefectIssue(projectKey, issueType, defect, inspection, baseUrl) {
  const enriched = { ...defect, playbackUrl: absoluteUrl(defect.playbackUrl) };
  const fields = {
    project: { key: projectKey },
    issuetype: issueType.id ? { id: issueType.id } : { name: issueType.name },
    summary: defectSummary(defect),
    description: buildAdf(enriched, inspection),
    labels: labelsFor(defect.trade, inspection.id),
  };
  const priority = priorityFor(inspection.severity);
  if (priority) fields.priority = { name: priority };
  let result = await jiraJson(route`/rest/api/3/issue`, {
    method: "POST",
    body: JSON.stringify({ fields }),
  });
  if (!result.ok && fields.priority) {
    // Some projects restrict priorities; retry plain rather than failing.
    delete fields.priority;
    result = await jiraJson(route`/rest/api/3/issue`, {
      method: "POST",
      body: JSON.stringify({ fields }),
    });
  }
  if (!result.ok || !result.data?.key) throw apiError(result, "Issue creation failed");
  await addClipLink(result.data.key, defect);
  return { mediaId: defect.mediaId, key: result.data.key, url: `${baseUrl}/browse/${result.data.key}` };
}

/**
 * One Jira issue per defect. Idempotent: stored mappings are returned as-is
 * instead of creating duplicates.
 */
export async function createIssuesForInspection({ projectKey, inspectionId }) {
  const key = checkProjectKey(projectKey);
  const inspection = await fetchInspection(inspectionId);
  if (!inspection.defects || inspection.defects.length === 0) {
    throw new Error("That inspection has no defects to file.");
  }
  const [baseUrl, issueType] = await Promise.all([
    getBaseUrl(),
    resolveIssueType(key),
  ]);
  const stored = (await storage.get(MAP_KEY(inspection.id))) ?? {};
  const issues = [];
  for (const defect of inspection.defects) {
    const existing = stored[defect.mediaId];
    if (existing?.key) {
      issues.push({ mediaId: defect.mediaId, key: existing.key, url: `${baseUrl}/browse/${existing.key}`, existing: true });
      continue;
    }
    const created = await createDefectIssue(key, issueType, defect, inspection, baseUrl);
    stored[defect.mediaId] = { key: created.key };
    issues.push(created);
  }
  await storage.set(MAP_KEY(inspection.id), stored);
  return { inspectionId: inspection.id, projectKey: key, issues };
}

export async function getStoredIssues(inspectionId) {
  const stored = (await storage.get(MAP_KEY(inspectionId))) ?? {};
  const baseUrl = await getBaseUrl();
  return Object.entries(stored).map(([mediaId, entry]) => ({
    mediaId,
    key: entry.key,
    url: `${baseUrl}/browse/${entry.key}`,
  }));
}

/** Outstanding VergeCare issues, optionally within one project. */
export async function searchOpenMaintenance(projectKey) {
  let jql = "labels = vergecare AND statusCategory != Done";
  if (projectKey) jql += ` AND project = "${checkProjectKey(projectKey)}"`;
  const fields = "key,summary,status,priority,labels";
  let result = await jiraJson(route`/rest/api/3/search/jql?jql=${jql}&fields=${fields}&maxResults=50`);
  if (!result.ok) {
    result = await jiraJson(route`/rest/api/3/search?jql=${jql}&fields=${fields}&maxResults=50`);
  }
  if (!result.ok) throw apiError(result, "Issue search failed");
  return parseIssueSearch(result.data);
}
