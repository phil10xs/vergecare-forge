import { describe, expect, it } from "vitest";
import { reportDetailEntries, sectionText } from "./report-sections";
import type { ChecklistItem } from "@/db/schema";

function item(overrides: Partial<ChecklistItem>): ChecklistItem {
  return {
    id: "id",
    jobId: "job",
    section: "hazards",
    label: "Label",
    checked: false,
    note: null,
    sort: 0,
    ...overrides,
  };
}

describe("sectionText", () => {
  it("combines notes, counts, and follow-ups", () => {
    const text = sectionText(
      "hazards",
      "One open riser.",
      [
        item({ label: "No exposed wiring", checked: true, note: "Verified dead" }),
        item({ label: "Openings guarded", checked: false }),
      ],
      null,
    );
    expect(text).toContain("One open riser.");
    expect(text).toContain("Checklist: 1/2 complete.");
    expect(text).toContain("Follow up: Openings guarded");
    expect(text).toContain("No exposed wiring — Verified dead");
  });

  it("adds site notes only to the site condition section", () => {
    const items = [item({ section: "site_condition", checked: true })];
    expect(sectionText("site_condition", null, items, "Heard a drip")).toContain(
      "Site notes: Heard a drip",
    );
    expect(
      sectionText("materials", null, items, "Heard a drip"),
    ).not.toContain("Site notes");
  });
});

describe("reportDetailEntries", () => {
  const report = { siteCondition: "Site ok.", nextSteps: "Book a visit." };

  it("shows site condition and next steps for repairs", () => {
    expect(reportDetailEntries(report, "repair")).toEqual([
      { key: "site_condition", body: "Site ok." },
      { key: "next_steps", body: "Book a visit." },
    ]);
  });

  it("shows site checklists for legacy rows without a type", () => {
    expect(reportDetailEntries(report, null)).toHaveLength(2);
  });

  it("hides site checklists for wishes", () => {
    expect(reportDetailEntries(report, "wishlist")).toEqual([]);
  });

  it("hides site checklists when no report exists yet", () => {
    expect(reportDetailEntries(null, "repair")).toEqual([]);
  });
});
