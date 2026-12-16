/**
 * Plain-language inspection summary, composed from stored fields (no extra
 * AI call): counts, trades, severity, checklist state, and the lead
 * finding per defect. Served as `summary` on the inspection aggregate so
 * every consumer (Forge UI, Rovo) shares one wording.
 */
export interface SummaryDefect {
  trade: string | null;
  description: string | null;
  transcript: string | null;
}

export interface SummaryChecklistItem {
  checked: boolean;
}

export function buildInspectionSummary(inspection: {
  title: string;
  severity: string | null;
  defects: SummaryDefect[];
  checklist: SummaryChecklistItem[];
}): string {
  const defects = inspection.defects ?? [];
  const trades = [...new Set(defects.map((d) => d.trade).filter(Boolean))];
  const done = (inspection.checklist ?? []).filter((i) => i.checked).length;
  const total = (inspection.checklist ?? []).length;
  const parts = [
    `${inspection.title}: ${defects.length} defect${defects.length === 1 ? "" : "s"}`,
  ];
  if (trades.length > 0) parts.push(`trades: ${trades.join(", ")}`);
  if (inspection.severity) parts.push(`severity: ${inspection.severity}`);
  if (total > 0) parts.push(`snag checklist ${done}/${total} complete`);
  const findings = defects
    .map((d) =>
      (d.description || d.transcript || "")
        .split(/[.\n]/)
        .map((s) => s.trim())
        .find(Boolean),
    )
    .filter(Boolean)
    .slice(0, 4);
  if (findings.length > 0) parts.push(`Top findings: ${findings.join(" | ")}`);
  return parts.join(". ").slice(0, 1000);
}
