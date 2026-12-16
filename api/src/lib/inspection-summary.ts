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

/**
 * Inspection title: address plus defect count, never a single trade or a
 * clipped sentence, so multi-defect inspections read correctly.
 */
export interface SnagRegion {
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DefectSnag {
  action: string;
  areas: string[];
}

/** Parse stored SAM regions, dropping malformed entries. */
export function parseRegions(raw: string | null): SnagRegion[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is SnagRegion =>
        !!entry &&
        typeof entry === "object" &&
        typeof (entry as SnagRegion).label === "string" &&
        ["x", "y", "w", "h"].every(
          (key) => typeof (entry as Record<string, unknown>)[key] === "number",
        ),
    );
  } catch {
    return [];
  }
}

/** "mould patch — lower-right area (~4% of frame)". */
export function describeRegion(region: SnagRegion): string {
  const cx = region.x + region.w / 2;
  const cy = region.y + region.h / 2;
  const horizon = cx < 0.33 ? "left" : cx < 0.67 ? "center" : "right";
  const vertical = cy < 0.33 ? "upper" : cy < 0.67 ? "middle" : "lower";
  const area = Math.round(region.w * region.h * 100);
  const where =
    horizon === "center" && vertical === "middle"
      ? "center"
      : `${vertical}-${horizon}`;
  return `${region.label} — ${where} area (~${area}% of frame)`;
}

function leadSentence(text: string | null): string | null {
  if (!text) return null;
  return (
    text
      .split(/[.\n]/)
      .map((s) => s.trim())
      .find(Boolean) ?? null
  );
}

/**
 * One actionable snag line per defect: trade plus the lead finding, with
 * narrated marked areas. Key fields only — no filler.
 */
export function buildDefectSnag(defect: {
  trade: string | null;
  description: string | null;
  transcript: string | null;
  regions: SnagRegion[];
}): DefectSnag {
  const trade = (defect.trade || "Maintenance").trim();
  const fix =
    leadSentence(defect.description) ??
    leadSentence(defect.transcript) ??
    "defect";
  return {
    action: `${trade}: ${fix.slice(0, 140)}`,
    areas: defect.regions.slice(0, 3).map(describeRegion),
  };
}

export function formatInspectionTitle(
  propertyAddress: string | null,
  siteName: string | null,
  defectCount: number,
): string {
  const shortAddress =
    (propertyAddress ?? siteName ?? "").split(",")[0]?.trim() || "Inspection";
  return `${shortAddress} — ${defectCount} defect${defectCount === 1 ? "" : "s"}`;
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
