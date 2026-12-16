import { mkdir, unlink, writeFile } from "fs/promises";
import { randomUUID } from "crypto";
import { tmpdir } from "os";
import { join, resolve, sep } from "path";
import { del as deleteBlob, put } from "@vercel/blob";
import { isCheckinBlobUrl } from "@/lib/checkin-blobs";

/** Vercel functions can write under the instance temp dir, not the app root. */
export const UPLOADS_DIR = process.env.VERCEL
  ? join(tmpdir(), "vergecare-uploads")
  : join(process.cwd(), "uploads");
export const MAX_UPLOAD_BYTES = 500 * 1024 * 1024;

export function mediaKind(mimeType: string): "photo" | "video" | "audio" | null {
  if (mimeType.startsWith("image/")) return "photo";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "audio";
  return null;
}

export function safeFilename(original: string): string {
  const base = original.split(/[\\/]/).pop() ?? "capture";
  return base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || "capture";
}

export async function saveUpload(
  jobId: string,
  originalName: string,
  mimeType: string,
  bytes: Buffer,
): Promise<{
  kind: "photo" | "video" | "audio";
  filename: string;
  sizeBytes: number;
}> {
  const kind = mediaKind(mimeType);
  if (!kind) throw new Error(`Unsupported file type: ${mimeType || "unknown"}`);
  if (bytes.length === 0) throw new Error("Empty file");
  if (bytes.length > MAX_UPLOAD_BYTES) {
    throw new Error("File exceeds the 500 MB limit");
  }
  if (docFilesDurable()) {
    const blob = await put(
      `checkins/${jobId}/${safeFilename(originalName)}`,
      new Blob([new Uint8Array(bytes)], { type: mimeType }),
      { access: "public", addRandomSuffix: true },
    );
    return { kind, filename: blob.url, sizeBytes: bytes.length };
  }
  const dir = join(UPLOADS_DIR, jobId);
  await mkdir(dir, { recursive: true });
  const filename = `${randomUUID()}-${safeFilename(originalName)}`;
  await writeFile(join(dir, filename), bytes);
  return { kind, filename, sizeBytes: bytes.length };
}

export function uploadPath(jobId: string, filename: string): string {
  const root = resolve(UPLOADS_DIR) + sep;
  const resolved = resolve(UPLOADS_DIR, jobId, filename);
  if (!resolved.startsWith(root)) throw new Error("Invalid path");
  return resolved;
}

/** Blob storage is available, so document files persist past the instance. */
export function docFilesDurable(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

/** Best-effort file removal for a replaced or deleted upload. */
export async function deleteUploadFile(
  dirKey: string,
  filename: string,
): Promise<void> {
  try {
    if (isCheckinBlobUrl(filename)) {
      await deleteBlob(filename);
      return;
    }
    await unlink(uploadPath(dirKey, filename));
  } catch {
    // The database row is the record. A stray file is harmless.
  }
}
