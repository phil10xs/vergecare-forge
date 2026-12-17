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
      hintedTrade: input.hintedTrade || undefined,
      blobs: input.blobs,
      frames: input.frames,
    }),
  }, token);
}

/** True when Blob client uploads are available (production). */
export async function uploadsConfigured(): Promise<boolean> {
  const { apiBase } = await config();
  const { grant: token } = await grant();
  const response = await fetch(`${apiBase}/api/uploads/token`, {
    headers: { "x-vergecare-grant": token },
  });
  if (!response.ok) return false;
  const body = (await response.json().catch(() => null)) as {
    configured?: boolean;
  } | null;
  return body?.configured === true;
}

export interface MultipartInput {
  propertyAddress: string;
  hintedTrade: string;
  files: File[];
  frames: (Blob | null)[];
}

/**
 * Local-dev submission: small captures go straight to the API as
 * multipart parts (the API stores them on local disk). Production uses
 * Blob uploads plus {@link submitInspection} instead.
 */
export async function submitInspectionMultipart(
  input: MultipartInput,
): Promise<{ id: string; status: string }> {
  const { apiBase } = await config();
  const { grant: token } = await grant();
  const form = new FormData();
  form.append("propertyAddress", input.propertyAddress);
  if (input.hintedTrade) form.append("hintedTrade", input.hintedTrade);
  let videoIndex = 0;
  input.files.forEach((file, i) => {
    form.append("media", file, file.name);
    if (file.type.startsWith("video/")) {
      const frame = input.frames[i];
      if (frame) {
        form.append(`frame_${videoIndex}`, new File([frame], "frame.jpg", { type: "image/jpeg" }));
      }
      videoIndex += 1;
    }
  });
  const response = await fetch(`${apiBase}/api/submissions`, {
    method: "POST",
    headers: { "x-vergecare-grant": token },
    body: form,
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(body?.error || `Request failed (${response.status}).`);
  }
  return (await response.json()) as { id: string; status: string };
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
