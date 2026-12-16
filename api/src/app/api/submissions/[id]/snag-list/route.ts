import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { checklistItem } from "@/db/schema";
import { hasApiAccess } from "@/server/auth";
import { getInspection, getLatestReport } from "@/server/reporting";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
