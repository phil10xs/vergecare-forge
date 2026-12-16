import { describe, expect, it } from "vitest";
import {
  buildDefectSnag,
  buildInspectionSummary,
  describeRegion,
  formatInspectionTitle,
} from "./inspection-summary";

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

describe("formatInspectionTitle", () => {
  it("shows the street address and defect count", () => {
    expect(formatInspectionTitle("12 Acacia Road, Flat 5", null, 3)).toBe(
      "12 Acacia Road — 3 defects",
    );
    expect(formatInspectionTitle("12 Acacia Road", null, 1)).toBe(
      "12 Acacia Road — 1 defect",
    );
  });

  it("falls back cleanly without an address", () => {
    expect(formatInspectionTitle(null, null, 2)).toBe("Inspection — 2 defects");
  });
});

describe("describeRegion", () => {
  it("narrates box position and coverage", () => {
    expect(describeRegion({ label: "tap", x: 0.4, y: 0.4, w: 0.2, h: 0.2 })).toBe(
      "tap — center area (~4% of frame)",
    );
  });
});

describe("buildDefectSnag", () => {
  it("builds a trade action with narrated areas", () => {
    expect(
      buildDefectSnag({
        trade: "Carpenter",
        description: "Drawer front detached. Box misaligned.",
        transcript: null,
        regions: [{ label: "drawer front", x: 0, y: 0.7, w: 0.6, h: 0.3 }],
      }),
    ).toEqual({
      action: "Carpenter: Drawer front detached",
      areas: ["drawer front — lower-left area (~18% of frame)"],
    });
  });

  it("falls back to transcript, then a bare defect", () => {
    expect(
      buildDefectSnag({
        trade: null,
        description: null,
        transcript: "Cupboard fell off",
        regions: [],
      }),
    ).toEqual({ action: "Maintenance: Cupboard fell off", areas: [] });
    expect(
      buildDefectSnag({ trade: null, description: null, transcript: null, regions: [] }),
    ).toEqual({ action: "Maintenance: defect", areas: [] });
  });
});
