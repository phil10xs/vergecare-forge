import { invoke, requestJira } from "@forge/bridge";
import { upload } from "@vercel/blob/client";
import type { Inspection, SubmissionBlob } from "./types";

async function config(): Promise<{ apiBase: string }> {
  return invoke("getConfig");
}

async function grant(): Promise<{ grant: string; expiresAt: string }> {
  return invoke("getGrant");
}

async function api<T>(path: string, init: RequestInit, auth: string): Promise<T> {
  const { apiBase } = await config();
  const response = await fetch(`${apiBase}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "x-vergecare-grant": auth,
      ...(init.headers || {}),
    },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(body?.error || `Request failed (${response.status}).`);
  }
  return (await response.json()) as T;
}

/** Upload one capture straight to Blob storage, via a grant-scoped token. */
export async function uploadCapture(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<SubmissionBlob> {
  const { apiBase } = await config();
  const { grant: token } = await grant();
  const blob = await upload(`forge/${Date.now()}-${file.name}`, file, {
    access: "public",
    handleUploadUrl: `${apiBase}/api/uploads/token?grant=${encodeURIComponent(token)}`,
    onUploadProgress: onProgress
      ? ({ loaded, total }) => onProgress(Math.round((loaded / total) * 100))
      : undefined,
  });
  return { url: blob.url, name: file.name, type: file.type, size: file.size };
}

export interface SubmissionInput {
  propertyAddress: string;
  priority: "low" | "medium" | "high";
  description: string;
  narration: string;
  hintedTrade: string;
  blobs: SubmissionBlob[];
  frames: string[];
}

/**
 * Submit an inspection. The API analyses synchronously, so this resolves
 * when the snag report is ready (minutes for long clips).
 */
export async function submitInspection(
  input: SubmissionInput,
): Promise<{ id: string; status: string }> {
  const { grant: token } = await grant();
  return api("/api/submissions", {
    method: "POST",
    body: JSON.stringify({
      propertyAddress: input.propertyAddress,
      priority: input.priority,
      description: input.description || undefined,
      narration: input.narration || undefined,
      hintedTrade: input.hintedTrade || undefined,
      blobs: input.blobs,
      frames: input.frames,
    }),
  }, token);
}

export async function fetchInspection(id: string): Promise<Inspection> {
  const { grant: token } = await grant();
  return api(`/api/submissions/${id}`, { method: "GET" }, token);
}

/** Local playback URL: blob URLs play directly, API paths need the grant. */
export async function resolvePlayback(url: string): Promise<string> {
  if (url.startsWith("http")) return url;
  const { apiBase } = await config();
  const { grant: token } = await grant();
  return `${apiBase}${url}?grant=${encodeURIComponent(token)}`;
}

export interface JiraProject {
  key: string;
  name: string;
}

export interface CreatedIssue {
  mediaId: string;
  key: string;
  url: string;
}

export async function getProjects(): Promise<JiraProject[]> {
  const result = (await invoke("getProjects")) as { projects: JiraProject[] };
  return result.projects;
}

export async function createIssues(
  inspectionId: string,
  projectKey: string
): Promise<CreatedIssue[]> {
  const result = (await invoke("createIssues", { inspectionId, projectKey })) as {
    issues: CreatedIssue[];
  };
  return result.issues;
}

export async function getCreatedIssues(inspectionId: string): Promise<CreatedIssue[]> {
  const result = (await invoke("getCreatedIssues", { inspectionId })) as {
    issues: CreatedIssue[];
  };
  return result.issues;
}

/**
 * Attach the original capture file to its issue as native evidence. Large
 * clips stay as remote links (added server-side) instead.
 */
export async function attachEvidence(issueKey: string, file: File): Promise<boolean> {
  try {
    const form = new FormData();
    form.append("file", file, file.name);
    const response = await requestJira(`/rest/api/3/issue/${issueKey}/attachments`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "X-Atlassian-Token": "no-check",
      },
      body: form as unknown as BodyInit,
    });
    return response.ok;
  } catch {
    return false;
  }
}
