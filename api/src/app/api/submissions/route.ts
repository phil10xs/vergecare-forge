import { NextResponse } from "next/server";
import { z } from "zod";
import { hasApiAccess } from "@/server/auth";
import { fetchSourceBytes, processInspection, type MediaSource } from "@/server/pipeline";
import { getInspection } from "@/server/reporting";
import { parseCheckinBlobs } from "@/lib/checkin-blobs";
import { MAX_SUBMISSION_BLOBS } from "@/lib/checkin-blobs";

// AI passes are slow (video analysis + SAM grounding + triage); allow the
// platform maximum. Hobby plans cap this at 60s — keep to 1-2 clips there.
export const maxDuration = 300;

const blobSchema = z.object({
  url: z.string(),
  name: z.string(),
  type: z.string(),
  size: z.number(),
});

const submissionSchema = z.object({
  propertyAddress: z.string().trim().min(1).max(500),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  description: z.string().trim().max(5000).default(""),
  requesterName: z.string().trim().max(200).nullish(),
  requesterContact: z.string().trim().max(200).nullish(),
  businessName: z.string().trim().max(200).nullish(),
  block: z.string().trim().max(200).nullish(),
  propertyType: z.string().trim().max(200).nullish(),
  country: z.string().trim().max(100).nullish(),
  hintedTrade: z.string().trim().max(100).nullish(),
  narration: z.string().trim().max(5000).nullish(),
  author: z.string().trim().max(200).default("Forge"),
  blobs: z.array(blobSchema).max(MAX_SUBMISSION_BLOBS).default([]),
  // Still-frame Blob URLs paired by index with the video blobs, for SAM grounding.
  frames: z.array(z.string()).max(MAX_SUBMISSION_BLOBS).default([]),
});

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

/**
 * Submit an inspection. The Forge app uploads captures straight to Blob
 * (see /api/uploads/token) and posts their URLs here; small files can also
 * be sent as multipart `media` parts with `frame_N` stills.
 */
export async function POST(request: Request) {
  if (!hasApiAccess(request)) return unauthorized();
  const contentType = request.headers.get("content-type") ?? "";

  try {
    if (contentType.includes("application/json")) {
      const parsed = submissionSchema.safeParse(await request.json());
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Invalid submission", issues: parsed.error.issues },
          { status: 400 },
        );
      }
      const input = parsed.data;
      const blobs = parseCheckinBlobs(JSON.stringify(input.blobs));
      if (!Array.isArray(blobs)) {
        return NextResponse.json({ error: blobs.error }, { status: 400 });
      }
      if (blobs.length === 0) {
        return NextResponse.json(
          { error: "Attach at least one video, photo, or voice note." },
          { status: 400 },
        );
      }
      const sources: MediaSource[] = [];
      for (const blob of blobs) {
        sources.push({ kind: "blob", blob, bytes: await fetchSourceBytes(blob.url) });
      }
      const frames: (Buffer | undefined)[] = [];
      for (const url of input.frames) {
        try {
          frames.push(await fetchSourceBytes(url));
        } catch {
          frames.push(undefined);
        }
      }
      const { jobId } = await processInspection(
        {
          propertyAddress: input.propertyAddress,
          priority: input.priority,
          description: input.description,
          requesterName: input.requesterName,
          requesterContact: input.requesterContact,
          businessName: input.businessName,
          block: input.block,
          propertyType: input.propertyType,
          country: input.country,
          hintedTrade: input.hintedTrade,
          narration: input.narration,
          author: input.author,
        },
        sources,
        frames,
      );
      const created = await getInspection(jobId);
      return NextResponse.json(
        { id: jobId, status: created?.status ?? "completed" },
        { status: 201 },
      );
    }

    // Multipart path for small direct uploads (local dev, short clips).
    const form = await request.formData();
    const text = (key: string) => {
      const value = form.get(key);
      return typeof value === "string" && value.trim() ? value.trim() : null;
    };
    const files = form
      .getAll("media")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);
    if (files.length === 0 || files.length > MAX_SUBMISSION_BLOBS) {
      return NextResponse.json(
        { error: `Attach 1 to ${MAX_SUBMISSION_BLOBS} captures.` },
        { status: 400 },
      );
    }
    const propertyAddress = text("propertyAddress");
    if (!propertyAddress) {
      return NextResponse.json(
        { error: "propertyAddress is required." },
        { status: 400 },
      );
    }
    const priority = text("priority");
    const sources: MediaSource[] = [];
    for (const file of files) {
      sources.push({
        kind: "file",
        name: file.name,
        type: file.type,
        bytes: Buffer.from(await file.arrayBuffer()),
      });
    }
    const frames: (Buffer | undefined)[] = [];
    const videoCount = sources.filter(
      (s) => s.kind === "file" && s.type.startsWith("video/"),
    ).length;
    for (let i = 0; i < videoCount; i++) {
      const frame = form.get(`frame_${i}`);
      frames.push(
        frame instanceof File && frame.size > 0
          ? Buffer.from(await frame.arrayBuffer())
          : undefined,
      );
    }
    const { jobId } = await processInspection(
      {
        propertyAddress,
        priority: priority === "low" || priority === "high" ? priority : "medium",
        description: text("description") ?? "",
        requesterName: text("requesterName"),
        requesterContact: text("requesterContact"),
        businessName: text("businessName"),
        block: text("block"),
        propertyType: text("propertyType"),
        country: text("country"),
        hintedTrade: text("hintedTrade"),
        narration: text("narration"),
        author: text("author") ?? "Forge",
      },
      sources,
      frames,
    );
    const created = await getInspection(jobId);
    return NextResponse.json(
      { id: jobId, status: created?.status ?? "completed" },
      { status: 201 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Submission failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
