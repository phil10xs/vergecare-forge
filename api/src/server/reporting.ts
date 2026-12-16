import { db } from "@/db";
import {
  checklistItem,
  job,
  jobNotes,
  siteMedia,
  siteReport,
  type Job,
  type SiteReport,
} from "@/db/schema";
import { asc, desc, eq } from "drizzle-orm";
import {
  CHECKLIST_TEMPLATE,
  REPORT_SECTIONS,
  type ReportSectionKey,
} from "@/lib/checklist-template";
import { inferTrade, initialRequestTitle } from "@/lib/media-inference";
import { formatInspectionTitle } from "@/lib/inspection-summary";
import { sectionText } from "@/lib/report-sections";
import { isCheckinBlobUrl } from "@/lib/checkin-blobs";
import { condenseTranscript } from "@/lib/transcript";

export async function ensureChecklist(jobId: string): Promise<void> {
  const existing = await db
    .select({ id: checklistItem.id })
    .from(checklistItem)
    .where(eq(checklistItem.jobId, jobId))
    .limit(1);
  if (existing.length > 0) return;
  await db.insert(checklistItem).values(
    CHECKLIST_TEMPLATE.map((template, index) => ({
      jobId,
      section: template.section,
      label: template.label,
      sort: index,
    })),
  );
}

export async function generateReport(
  jobId: string,
  author: string,
  options: { markSubmitted?: boolean } = {},
): Promise<SiteReport> {
  const [jobRow] = await db.select().from(job).where(eq(job.id, jobId));
  if (!jobRow) throw new Error("Job not found");
  const items = await db
    .select()
    .from(checklistItem)
    .where(eq(checklistItem.jobId, jobId))
    .orderBy(asc(checklistItem.sort));
  const [notes] = await db
    .select()
    .from(jobNotes)
    .where(eq(jobNotes.jobId, jobId));
  const media = await db
    .select()
    .from(siteMedia)
    .where(eq(siteMedia.jobId, jobId))
    .orderBy(asc(siteMedia.createdAt));
  const narration =
    condenseTranscript(
      media
        .map((row) => row.narration?.trim() || row.transcript?.trim())
        .filter((value): value is string => Boolean(value))
        .join(" "),
    ) || null;

  const bySection = (section: ReportSectionKey) =>
    items.filter((item) => item.section === section);
  const done = items.filter((item) => item.checked).length;
  const [report] = await db
    .insert(siteReport)
    .values({
      jobId,
      author,
      notes: `${jobRow.title} — ${done}/${items.length} checks complete across ${media.length} capture${media.length === 1 ? "" : "s"}.`,
      siteCondition: sectionText(
        "site_condition",
        notes?.siteCondition ?? null,
        bySection("site_condition"),
        narration,
      ),
      hazards: sectionText("hazards", notes?.hazards ?? null, bySection("hazards"), null),
      materials: sectionText(
        "materials",
        notes?.materials ?? null,
        bySection("materials"),
        null,
      ),
      nextSteps: sectionText(
        "next_steps",
        notes?.nextSteps ?? null,
        bySection("next_steps"),
        null,
      ),
      mediaUrls: media.map((row) =>
        isCheckinBlobUrl(row.filename) ? row.filename : `/api/media/${row.id}`,
      ),
    })
    .returning();
  if (!report) throw new Error("Report insert failed");
  if (options.markSubmitted !== false) {
    await db
      .update(job)
      .set({ status: "completed", updatedAt: new Date() })
      .where(eq(job.id, jobId));
  }
  return report;
}

export async function getLatestReport(
  jobId: string,
): Promise<SiteReport | undefined> {
  const [report] = await db
    .select()
    .from(siteReport)
    .where(eq(siteReport.jobId, jobId))
    .orderBy(desc(siteReport.createdAt))
    .limit(1);
  return report;
}

export interface InspectionInput {
  requesterName?: string | null;
  requesterContact?: string | null;
  businessName?: string | null;
  propertyAddress: string;
  block?: string | null;
  propertyType?: string | null;
  propertyTypeOther?: string | null;
  priority: "low" | "medium" | "high";
  description: string;
  country?: string | null;
  propertyRole?: string | null;
}

export async function createInspection(input: InspectionInput): Promise<Job> {
  const shortAddress =
    input.propertyAddress.split(",")[0]?.trim() || input.propertyAddress;
  const [row] = await db
    .insert(job)
    .values({
      title: initialRequestTitle("repair", null, shortAddress),
      siteName: input.propertyAddress,
      status: "requested",
      priority: input.priority,
      tradesmanTrade: null,
      source: "forge",
      requesterName: input.requesterName ?? null,
      requesterContact: input.requesterContact ?? null,
      businessName: input.businessName ?? null,
      propertyAddress: input.propertyAddress,
      block: input.block ?? null,
      propertyType: input.propertyType ?? null,
      propertyTypeOther: input.propertyTypeOther ?? null,
      checkinType: "repair",
      country: input.country ?? null,
      propertyRole: input.propertyRole ?? null,
      notes: input.description,
    })
    .returning();
  if (!row) throw new Error("Request insert failed");
  await ensureChecklist(row.id);
  return row;
}

export async function saveVideoAnalysis(
  mediaId: string,
  transcript: string,
  description: string,
  trade: string | null,
): Promise<void> {
  await db
    .update(siteMedia)
    .set({
      transcript: transcript || null,
      visualDescription: description || null,
      detectedTrade: trade,
    })
    .where(eq(siteMedia.id, mediaId));
}

export async function saveAudioTranscript(
  mediaId: string,
  transcript: string,
): Promise<void> {
  await db
    .update(siteMedia)
    .set({ transcript: transcript || null })
    .where(eq(siteMedia.id, mediaId));
}

/**
 * Job title + trade, best evidence first: the explicit hint, then the
 * Meta-detected trade, then keyword inference over transcripts and notes.
 */
export async function applyInference(
  jobId: string,
  hintedTrade?: string | null,
): Promise<void> {
  const [row] = await db.select().from(job).where(eq(job.id, jobId));
  if (!row) return;
  const media = await db
    .select()
    .from(siteMedia)
    .where(eq(siteMedia.jobId, jobId))
    .orderBy(asc(siteMedia.createdAt));
  const seen = media
    .map(
      (entry) =>
        [entry.transcript?.trim(), entry.visualDescription?.trim()]
          .filter(Boolean)
          .join(" "),
    )
    .filter(Boolean)
    .join(" ");
  const text = [seen, row.notes?.trim()].filter(Boolean).join("\n");
  const metaTrade = media
    .map((entry) => entry.detectedTrade?.trim())
    .find((value): value is string => Boolean(value));
  const trade =
    hintedTrade && hintedTrade !== "Other"
      ? hintedTrade
      : (metaTrade ?? inferTrade(text) ?? "General");
  const title = formatInspectionTitle(
    row.propertyAddress,
    row.siteName,
    media.length,
  );
  await db
    .update(job)
    .set({
      title,
      tradesmanTrade: trade,
      updatedAt: new Date(),
    })
    .where(eq(job.id, jobId));
}

export async function getInspection(jobId: string): Promise<Job | undefined> {
  const [row] = await db.select().from(job).where(eq(job.id, jobId));
  return row;
}

export { REPORT_SECTIONS };
export type { ReportSectionKey };
