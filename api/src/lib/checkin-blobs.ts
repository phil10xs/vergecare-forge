// Blob-URL helpers, ported from vergesnag lib/checkin-blobs.ts
// (repair mode only; the Forge API has no wishlist surface).
export const MAX_SUBMISSION_BLOBS = 4;
export const MAX_BLOB_BYTES = 500 * 1024 * 1024;

const BLOB_HOST_SUFFIX = ".public.blob.vercel-storage.com";

export interface CheckinBlob {
  url: string;
  name: string;
  type: string;
  size: number;
}

export function isCheckinBlobUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.endsWith(BLOB_HOST_SUFFIX) &&
      parsed.hostname.length > BLOB_HOST_SUFFIX.length &&
      parsed.username === "" &&
      parsed.password === ""
    );
  } catch {
    return false;
  }
}

function blobKindAllowed(type: string): boolean {
  return type.startsWith("video/") || type.startsWith("image/");
}

export function parseCheckinBlobs(
  raw: string | null,
): CheckinBlob[] | { error: string } {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { error: "The video upload was incomplete." };
  }
  if (!Array.isArray(parsed)) {
    return { error: "The video upload was incomplete." };
  }
  if (parsed.length === 0) return [];
  if (parsed.length > MAX_SUBMISSION_BLOBS) {
    return { error: `Send at most ${MAX_SUBMISSION_BLOBS} videos per inspection.` };
  }
  const blobs: CheckinBlob[] = [];
  for (const entry of parsed) {
    if (!entry || typeof entry !== "object") {
      return { error: "The video upload was incomplete." };
    }
    const record = entry as Record<string, unknown>;
    const url = typeof record.url === "string" ? record.url : "";
    const name = typeof record.name === "string" ? record.name : "clip";
    const type = typeof record.type === "string" ? record.type.split(";")[0] : "";
    const size = typeof record.size === "number" ? record.size : 0;
    if (!isCheckinBlobUrl(url) || !blobKindAllowed(type ?? "")) {
      return { error: "The video upload was rejected." };
    }
    if (!Number.isFinite(size) || size <= 0 || size > MAX_BLOB_BYTES) {
      return { error: "File exceeds the 500 MB limit" };
    }
    blobs.push({ url, name: name.slice(0, 120), type: type ?? "", size });
  }
  return blobs;
}
