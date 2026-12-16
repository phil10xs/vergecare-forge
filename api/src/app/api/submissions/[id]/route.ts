import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { checklistItem, siteMedia } from "@/db/schema";
import { hasApiAccess } from "@/server/auth";
import { getInspection, getLatestReport } from "@/server/reporting";
import { isCheckinBlobUrl } from "@/lib/checkin-blobs";
import {
  buildDefectSnag,
  buildInspectionSummary,
  parseRegions,
} from "@/lib/inspection-summary";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Full inspection aggregate: status + defects + snag list in one call. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!hasApiAccess(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  if (!UUID.test(id)) {
    return NextResponse.json({ error: "Invalid inspection id" }, { status: 400 });
  }
  const row = await getInspection(id);
  if (!row) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const media = await db
    .select()
    .from(siteMedia)
    .where(eq(siteMedia.jobId, id))
    .orderBy(asc(siteMedia.createdAt));
  const items = await db
    .select()
    .from(checklistItem)
    .where(eq(checklistItem.jobId, id))
    .orderBy(asc(checklistItem.sort));
  const report = await getLatestReport(id);
  return NextResponse.json({
    id: row.id,
    status: row.status,
    title: row.title,
    summary: buildInspectionSummary({
      title: row.title,
      severity: row.severity,
      defects: media.map((entry) => ({
        trade: entry.detectedTrade,
        description: entry.visualDescription,
        transcript: entry.transcript,
      })),
      checklist: items.map((item) => ({ checked: item.checked })),
    }),
    trade: row.tradesmanTrade,
    severity: row.severity,
    costBand: row.costBand,
    priority: row.priority,
    propertyAddress: row.propertyAddress,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    defects: media.map((entry) => {
      const regions = parseRegions(entry.regions);
      return {
        mediaId: entry.id,
        kind: entry.kind,
        mimeType: entry.mimeType,
        playbackUrl: isCheckinBlobUrl(entry.filename)
          ? entry.filename
          : `/api/media/${entry.id}`,
        transcript: entry.transcript,
        description: entry.visualDescription,
        trade: entry.detectedTrade,
        regions,
        snag: buildDefectSnag({
          trade: entry.detectedTrade,
          description: entry.visualDescription,
          transcript: entry.transcript,
          regions,
        }),
      };
    }),
    checklist: items.map((item) => ({
      id: item.id,
      section: item.section,
      label: item.label,
      checked: item.checked,
      note: item.note,
    })),
    report: report
      ? {
          notes: report.notes,
          siteCondition: report.siteCondition,
          hazards: report.hazards,
          materials: report.materials,
          nextSteps: report.nextSteps,
        }
      : null,
  });
}
