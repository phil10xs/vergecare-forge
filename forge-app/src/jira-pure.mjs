/**
 * Pure Jira mapping logic (no @forge imports, so it unit-tests anywhere).
 * Videos in, Jira issues out: one issue per defect.
 */

export const PREFERRED_ISSUE_TYPES = ["Task", "Story", "Bug"];

/** Severity from the AI triage maps onto standard Jira priority names. */
export function priorityFor(severity) {
  if (severity === "high") return "High";
  if (severity === "medium") return "Medium";
  if (severity === "low") return "Low";
  return null;
}

/** Labels group one inspection's issues and carry the trade for JQL. */
export function labelsFor(trade, inspectionId) {
  const labels = ["vergecare"];
  if (trade) {
    const slug = trade
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (slug) labels.push(`vergecare-trade-${slug}`);
  }
  if (inspectionId) labels.push(`vc-${String(inspectionId).slice(0, 8)}`);
  return labels;
}

/** "mould patch — lower-right area (~12% of frame)". */
export function describeRegion(region) {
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

export function defectSummary(defect) {
  const trade = (defect.trade || "Maintenance").trim();
  const lead = (defect.description || defect.transcript || "defect")
    .split(/[.\n]/)
    .map((s) => s.trim())
    .find(Boolean)
    ?.slice(0, 120);
  return `${trade}: ${lead || "defect"}`.slice(0, 255);
}

function paragraph(text, marks) {
  return {
    type: "paragraph",
    content: [{ type: "text", text, ...(marks ? { marks } : {}) }],
  };
}

function heading(text) {
  return {
    type: "heading",
    attrs: { level: 3 },
    content: [{ type: "text", text }],
  };
}

const SNAG_SECTIONS = [
  ["site_condition", "Site condition"],
  ["hazards", "Hazards"],
  ["materials", "Materials"],
  ["next_steps", "Next steps"],
];

function snagBullet(item) {
  const mark = item.checked ? "☑" : "☐";
  const note = item.note ? ` — ${item.note.slice(0, 120)}` : "";
  return {
    type: "listItem",
    content: [paragraph(`${mark} ${item.label}${note}`)],
  };
}

/** Atlassian Document Format body for a defect issue. No cost figures. */
export function buildAdf(defect, inspection) {
  const trade = defect.trade || "General";
  const checklist = inspection.checklist ?? [];
  const done = checklist.filter((item) => item.checked).length;
  const content = [
    paragraph(`VergeCare found a defect needing a ${trade}.`),
  ];
  if (defect.description) {
    content.push(heading("What the footage shows"), paragraph(defect.description));
  }
  if (defect.transcript) {
    content.push(heading("What was heard"), paragraph(defect.transcript));
  }
  if (defect.regions && defect.regions.length > 0) {
    content.push(heading("Marked areas"));
    content.push({
      type: "bulletList",
      content: defect.regions.slice(0, 3).map((region) => ({
        type: "listItem",
        content: [paragraph(describeRegion(region))],
      })),
    });
  }
  if (checklist.length > 0) {
    content.push(heading(`Snag list — ${done}/${checklist.length} complete`));
    for (const [key, label] of SNAG_SECTIONS) {
      const items = checklist.filter((item) => item.section === key);
      if (items.length === 0) continue;
      content.push(paragraph(label, [{ type: "strong" }]));
      content.push({ type: "bulletList", content: items.map(snagBullet) });
    }
  }
  if (defect.playbackUrl) {
    content.push({
      type: "paragraph",
      content: [
        {
          type: "text",
          text: "Open the inspection clip",
          marks: [{ type: "link", attrs: { href: defect.playbackUrl } }],
        },
      ],
    });
  }
  content.push(paragraph(`Inspection ${inspection.id} · Created by VergeCare.`));
  return { version: 1, type: "doc", content };
}

/** Normalize createmeta/issuetype payloads (shape varies by endpoint). */
export function parseIssueTypes(body) {
  const list = Array.isArray(body)
    ? body
    : (body?.values ?? body?.issueTypes ?? []);
  return list
    .filter((t) => t && typeof t.name === "string")
    .map((t) => ({ id: t.id != null ? String(t.id) : null, name: t.name, subtask: t.subtask === true }));
}

/** Preferred standard type, else first non-subtask, else first available. */
export function pickIssueType(types) {
  const pool = types.filter((t) => !t.subtask);
  const usable = pool.length > 0 ? pool : types;
  for (const name of PREFERRED_ISSUE_TYPES) {
    const hit = usable.find((t) => t.name === name);
    if (hit) return hit;
  }
  return usable[0] ?? null;
}

/** Normalize search results (search/jql and legacy search share this shape). */
export function parseIssueSearch(body) {
  const issues = Array.isArray(body?.issues) ? body.issues : [];
  return issues.map((issue) => ({
    key: issue.key,
    summary: issue.fields?.summary ?? "",
    status: issue.fields?.status?.name ?? "Unknown",
    priority: issue.fields?.priority?.name ?? null,
    labels: Array.isArray(issue.fields?.labels) ? issue.fields.labels : [],
  }));
}
