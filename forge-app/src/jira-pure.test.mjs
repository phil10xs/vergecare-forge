import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildAdf,
  defectSummary,
  describeRegion,
  labelsFor,
  parseIssueSearch,
  parseIssueTypes,
  pickIssueType,
  priorityFor,
} from "./jira-pure.mjs";

describe("priorityFor", () => {
  it("maps severity onto Jira priority names", () => {
    assert.equal(priorityFor("high"), "High");
    assert.equal(priorityFor("medium"), "Medium");
    assert.equal(priorityFor("low"), "Low");
    assert.equal(priorityFor(null), null);
    assert.equal(priorityFor("bogus"), null);
  });
});

describe("labelsFor", () => {
  it("builds grouping + trade labels", () => {
    assert.deepEqual(labelsFor("Heating engineer", "12345678-90ab"), [
      "vergecare",
      "vergecare-trade-heating-engineer",
      "vc-12345678",
    ]);
    assert.deepEqual(labelsFor(null, null), ["vergecare"]);
  });
});

describe("describeRegion", () => {
  it("narrates box position and coverage", () => {
    assert.equal(
      describeRegion({ label: "mould patch", x: 0.7, y: 0.7, w: 0.2, h: 0.2 }),
      "mould patch — lower-right area (~4% of frame)"
    );
    assert.equal(
      describeRegion({ label: "tap", x: 0.4, y: 0.4, w: 0.2, h: 0.2 }),
      "tap — center area (~4% of frame)"
    );
  });
});

describe("defectSummary", () => {
  it("combines trade with the lead sentence", () => {
    assert.equal(
      defectSummary({ trade: "Plumber", description: "Tap drips. Handle loose.", transcript: null }),
      "Plumber: Tap drips"
    );
  });
  it("caps at the Jira summary limit", () => {
    const summary = defectSummary({ trade: "Tiler", description: "x".repeat(500), transcript: null });
    assert.ok(summary.length <= 255);
  });
});

describe("buildAdf", () => {
  it("builds a doc with sections, regions, snag list, and clip link", () => {
    const adf = buildAdf(
      {
        trade: "Painter",
        description: "Peeling paint.",
        transcript: "Wall is damp",
        regions: [{ label: "damp patch", x: 0, y: 0, w: 0.5, h: 0.5 }],
        playbackUrl: "https://example.com/clip.mp4",
      },
      {
        id: "insp-1",
        checklist: [
          { section: "hazards", label: "No exposed wiring", checked: true, note: null },
          { section: "hazards", label: "Edges guarded", checked: false, note: "second floor" },
        ],
      }
    );
    assert.equal(adf.type, "doc");
    const text = JSON.stringify(adf);
    assert.match(text, /Peeling paint/);
    assert.match(text, /Wall is damp/);
    assert.match(text, /upper-left area/);
    assert.match(text, /example\.com\/clip\.mp4/);
    assert.match(text, /Snag list — 1\/2 complete/);
    assert.match(text, /☑ No exposed wiring/);
    assert.match(text, /☐ Edges guarded — second floor/);
    assert.doesNotMatch(text, /£|\bcost\b/i);
  });
  it("omits empty sections", () => {
    const adf = buildAdf(
      { trade: null, description: null, transcript: null, regions: [], playbackUrl: null },
      { id: "insp-2", checklist: [] }
    );
    const text = JSON.stringify(adf);
    assert.match(text, /needing a General/);
    assert.doesNotMatch(text, /Snag list/);
  });
});

describe("parseIssueTypes + pickIssueType", () => {
  it("reads paged, bare, and legacy shapes", () => {
    assert.deepEqual(parseIssueTypes({ values: [{ id: 1, name: "Task", subtask: false }] }), [
      { id: "1", name: "Task", subtask: false },
    ]);
    assert.deepEqual(parseIssueTypes([{ name: "Bug" }]), [{ id: null, name: "Bug", subtask: false }]);
    assert.deepEqual(parseIssueTypes({ issueTypes: [{ name: "Story" }] }), [
      { id: null, name: "Story", subtask: false },
    ]);
    assert.deepEqual(parseIssueTypes({}), []);
  });
  it("prefers Task, skips subtasks", () => {
    const types = parseIssueTypes({
      values: [
        { id: 5, name: "Sub-task", subtask: true },
        { id: 2, name: "Request", subtask: false },
        { id: 1, name: "Task", subtask: false },
      ],
    });
    assert.equal(pickIssueType(types).name, "Task");
    assert.equal(pickIssueType(types.filter((t) => t.name !== "Task")).name, "Request");
    assert.equal(pickIssueType([]), null);
  });
});

describe("parseIssueSearch", () => {
  it("normalizes issues and null priorities", () => {
    assert.deepEqual(
      parseIssueSearch({
        issues: [
          { key: "M-1", fields: { summary: "Fix tap", status: { name: "To Do" }, priority: null, labels: ["vergecare"] } },
        ],
      }),
      [{ key: "M-1", summary: "Fix tap", status: "To Do", priority: null, labels: ["vergecare"] }]
    );
    assert.deepEqual(parseIssueSearch({}), []);
  });
});
