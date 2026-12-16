import { eq } from "drizzle-orm";
import { db } from "@/db";
import { job, siteMedia } from "@/db/schema";
import { analyzeVideo, assessIssue } from "./analyze-video";
import { conceptFromAnalysis, localizeIssue } from "./sam";
import { transcribeVoice } from "./voice";
import {
  MAX_UPLOAD_BYTES,
  mediaKind,
  safeFilename,
  saveUpload,
} from "./media-store";
import {
  applyInference,
  createInspection,
  generateReport,
  saveAudioTranscript,
  saveVideoAnalysis,
  type InspectionInput,
} from "./reporting";
import type { CheckinBlob } from "@/lib/checkin-blobs";

const MAX_FRAME_BYTES = 2 * 1024 * 1024;

export type MediaSource =
  | { kind: "file"; name: string; type: string; bytes: Buffer }
  | { kind: "blob"; blob: CheckinBlob; bytes: Buffer };

async function attachVideoAnalysis(
  jobId: string,
  mediaId: string,
  bytes: Buffer,
  mimeType: string,
  frame: Buffer | undefined,
): Promise<void> {
  const analysis = await analyzeVideo(bytes, mimeType);
  if (!analysis) return;
  await saveVideoAnalysis(
    mediaId,
    analysis.transcript,
    analysis.description,
    analysis.trade,
  );
  if (frame && frame.length > 0 && frame.length <= MAX_FRAME_BYTES) {
    const concept = conceptFromAnalysis(analysis);
    if (concept) {
      const regions = await localizeIssue(frame, concept);
      if (regions) {
        await db
          .update(siteMedia)
          .set({ regions: JSON.stringify(regions) })
          .where(eq(siteMedia.id, mediaId));
      }
    }
  }
  const assessment = await assessIssue(analysis.transcript, analysis.description);
  if (assessment) {
    await db
      .update(job)
      .set({
        severity: assessment.severity,
        costBand: assessment.costBand,
        updatedAt: new Date(),
      })
      .where(eq(job.id, jobId));
  }
}

async function attachAudioAnalysis(
  mediaId: string,
  bytes: Buffer,
  mimeType: string,
): Promise<void> {
  const transcript = await transcribeVoice(bytes, mimeType);
  if (!transcript) return;
  await saveAudioTranscript(mediaId, transcript);
}

/**
 * Photos ground directly: a known damage noun in the narration becomes the
 * SAM concept for the photo itself. No narration match, no regions — the
 * photo is still stored for the report.
 */
async function attachPhotoAnalysis(
  mediaId: string,
  bytes: Buffer,
  narration: string | null,
): Promise<void> {
  if (!narration?.trim()) return;
  const concept = conceptFromAnalysis({
    object: null,
    description: narration,
    transcript: "",
  });
  if (!concept) return;
  const regions = await localizeIssue(bytes, concept);
  if (!regions) return;
  await db
    .update(siteMedia)
    .set({ regions: JSON.stringify(regions) })
    .where(eq(siteMedia.id, mediaId));
}

export async function fetchSourceBytes(url: string): Promise<Buffer> {
  const response = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(90_000),
  });
  if (!response.ok) throw new Error("We couldn't read the uploaded video.");
  const headerType = response.headers.get("content-type")?.split(";")[0] ?? "";
  if (
    headerType &&
    !headerType.startsWith("video/") &&
    !headerType.startsWith("audio/") &&
    !headerType.startsWith("image/") &&
    headerType !== "application/octet-stream"
  ) {
    throw new Error("The uploaded file was not supported.");
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length === 0) throw new Error("Empty file");
  if (bytes.length > MAX_UPLOAD_BYTES) {
    throw new Error("File exceeds the 500 MB limit");
  }
  return bytes;
}

async function saveSource(
  jobId: string,
  source: MediaSource,
  narration: string | null,
  frame: Buffer | undefined,
): Promise<void> {
  const name = source.kind === "file" ? source.name : source.blob.name;
  const type = source.kind === "file" ? source.type : source.blob.type;
  const kind = mediaKind(type);
  if (!kind) throw new Error(`Unsupported file type: ${type || "unknown"}`);
  const bytes = source.bytes;
  if (bytes.length === 0) throw new Error("Empty file");

  const blobUrl = source.kind === "blob" ? source.blob.url : null;
  let filename: string;
  let sizeBytes: number;
  if (source.kind === "blob") {
    // Client-uploaded blobs stay the source of truth; no re-upload.
    filename = source.blob.url;
    sizeBytes = bytes.length;
  } else {
    try {
      const saved = await saveUpload(jobId, name, type, bytes);
      filename = saved.filename;
      sizeBytes = saved.sizeBytes;
    } catch (error) {
      if (!blobUrl) throw error;
      filename = safeFilename(name);
      sizeBytes = bytes.length;
    }
  }

  const [row] = await db
    .insert(siteMedia)
    .values({
      jobId,
      kind,
      filename,
      blobUrl,
      mimeType: type,
      sizeBytes,
      narration,
    })
    .returning();
  if (!row) return;

  if (kind === "video") {
    await attachVideoAnalysis(jobId, row.id, bytes, type, frame);
  } else if (kind === "audio") {
    await attachAudioAnalysis(row.id, bytes, type);
  } else {
    await attachPhotoAnalysis(row.id, bytes, narration);
  }
}

export interface ProcessInspectionInput extends InspectionInput {
  author: string;
  hintedTrade?: string | null;
  narration?: string | null;
}

/**
 * Full inspection run: create the job, store + analyse every capture,
 * infer the trade, and generate the snag report. AI failures degrade to
 * nulls per capture; only storage/DB failures abort the run.
 */
export async function processInspection(
  input: ProcessInspectionInput,
  sources: MediaSource[],
  frames: (Buffer | undefined)[],
): Promise<{ jobId: string }> {
  const created = await createInspection(input);
  let videoIndex = 0;
  for (const source of sources) {
    const type = source.kind === "file" ? source.type : source.blob.type;
    const frame =
      mediaKind(type) === "video" ? frames[videoIndex] : undefined;
    if (mediaKind(type) === "video") videoIndex += 1;
    await saveSource(created.id, source, input.narration ?? null, frame);
  }
  await applyInference(created.id, input.hintedTrade ?? null);
  await generateReport(created.id, input.author);
  return { jobId: created.id };
}
