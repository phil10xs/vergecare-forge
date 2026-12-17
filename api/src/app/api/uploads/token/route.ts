import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { hasApiAccess } from "@/server/auth";

/**
 * Blob client-upload tokens so the Forge app can send large videos straight
 * to storage (serverless request bodies cap at a few MB). Mirrors the
 * vergesnag checkin-upload route, plus API-token auth.
 */
/**
 * Storage probe: true when Blob client uploads will work. The frontend
 * uses this to pick Blob uploads (production) or direct multipart posts
 * (local dev, where the API stores captures on local disk).
 */
export async function GET(request: Request): Promise<NextResponse> {
  if (!hasApiAccess(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({
    configured: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
  });
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!hasApiAccess(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { error: "Uploads are not configured" },
      { status: 503 },
    );
  }
  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json({ error: "Invalid upload request" }, { status: 400 });
  }
  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith("forge/") || pathname.includes("..")) {
          throw new Error("Invalid upload path");
        }
        return {
          allowedContentTypes: ["image/*", "video/*", "audio/*"],
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload rejected";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
