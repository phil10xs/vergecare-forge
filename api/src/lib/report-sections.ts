import type { ChecklistItem } from "@/db/schema";
import type { ReportSectionKey } from "./checklist-template";

export type ReportDetailEntry = { key: string; body: string | null };

/**
 * Site checklist detail for the visit report. Repairs show site
 * condition plus next steps; wishes show neither — a chandelier has
 * no access routes to sign. Legacy rows without a type read as repair.
 */
export function reportDetailEntries(
  report:
    | {
        siteCondition: string | null;
        nextSteps: string | null;
      }
    | null
    | undefined,
  checkinType: string | null,
): ReportDetailEntry[] {
  if (!report || checkinType === "wishlist") return [];
  return [
    { key: "site_condition", body: report.siteCondition },
    { key: "next_steps", body: report.nextSteps },
  ];
}

export function sectionText(
  section: ReportSectionKey,
  note: string | null,
  items: ChecklistItem[],
  narration: string | null,
): string {
  const lines: string[] = [];
  if (note) lines.push(note);
  const done = items.filter((item) => item.checked).length;
  lines.push(`Checklist: ${done}/${items.length} complete.`);
  for (const item of items.filter((item) => !item.checked)) {
    lines.push(
      `Follow up: ${item.label}${item.note ? ` — ${item.note}` : ""}`,
    );
  }
  for (const item of items.filter((item) => item.checked && item.note)) {
    lines.push(`${item.label} — ${item.note}`);
  }
  if (section === "site_condition" && narration) {
    lines.push(`Site notes: ${narration}`);
  }
  return lines.join("\n");
}
