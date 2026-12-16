import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import { db } from "@/db";
import { siteMedia } from "@/db/schema";
import { eq } from "drizzle-orm";
import { isCheckinBlobUrl } from "@/lib/checkin-blobs";
import { hasApiAccess } from "@/server/auth";
import { uploadPath } from "@/server/media-store";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!hasApiAccess(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const [row] = await db.select().from(siteMedia).where(eq(siteMedia.id, id));
  if (!row) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (isCheckinBlobUrl(row.filename)) {
    return NextResponse.redirect(row.filename, 302);
  }
  try {
    const bytes = await readFile(uploadPath(row.jobId, row.filename));
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": row.mimeType,
        "Content-Length": String(bytes.length),
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
