import { describe, expect, it } from "vitest";
import { buildInspectionSummary } from "./inspection-summary";

describe("buildInspectionSummary", () => {
  it("composes counts, trades, severity, checklist, and findings", () => {
    const summary = buildInspectionSummary({
      title: "Cleaner request — 14 Demo Street",
      severity: "low",
      defects: [
        { trade: "Cleaner", description: "Glass screen stained.", transcript: null },
        { trade: "Carpenter", description: null, transcript: "Drawer fell off" },
      ],
      checklist: [{ checked: true }, { checked: false }],
    });
    expect(summary).toMatch(/2 defects/);
    expect(summary).toMatch(/Cleaner, Carpenter/);
    expect(summary).toMatch(/severity: low/);
    expect(summary).toMatch(/snag checklist 1\/2 complete/);
    expect(summary).toMatch(/Glass screen stained/);
    expect(summary).toMatch(/Drawer fell off/);
  });

  it("handles empty inspections without crashing", () => {
    expect(
      buildInspectionSummary({ title: "New", severity: null, defects: [], checklist: [] }),
    ).toMatch(/0 defects/);
  });
});
