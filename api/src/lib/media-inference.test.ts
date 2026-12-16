import { describe, expect, it } from "vitest";
import {
  buildTitle,
  buildWishTitle,
  inferTrade,
  initialRequestTitle,
  nextTrade,
  rankTrades,
} from "./media-inference";

describe("inferTrade", () => {
  it.each([
    ["kitchen tap leaking under the sink", "Plumber"],
    ["fusebox keeps tripping", "Electrician"],
    ["broken wardrobe door hinge", "Carpenter"],
    ["boiler kettling, no hot water", "Heating engineer"],
    ["damp patch spreading on the wall", "Painter"],
    ["slipped slates after the storm", "Roofer"],
    ["grout crumbling around the tiles", "Tiler"],
    ["strong smell of gas in the kitchen", "Gas engineer"],
    ["ceiling needs a fresh skim", "Plasterer"],
    ["blocked kitchen drain", "Plumber"],
    [
      "narrow side garden between brick walls, mossy slabs with weeds, overgrown edges",
      "Gardener",
    ],
    ["hot plate needs a proper clean, send a cleaner", "Cleaner"],
  ])("infers %s → %s", (text, trade) => {
    expect(inferTrade(text)).toBe(trade);
  });

  it("matches whole words only", () => {
    expect(inferTrade("blocked drain")).toBe("Plumber");
    expect(inferTrade("hello there")).toBeNull();
  });

  it("prefers an explicitly named trade", () => {
    expect(inferTrade("need a roofer, and the tap drips")).toBe("Roofer");
  });

  it("returns null when nothing matches", () => {
    expect(inferTrade("hello there")).toBeNull();
    expect(inferTrade("   ")).toBeNull();
  });

  it.each([
    "the sash window will not close",
    "double glazing has failed",
    "uPVC window frame is cracked",
    "glazing cracked in the bedroom",
  ])("keeps window language as Joiner: %s", (text) => {
    expect(inferTrade(text)).toBe("Joiner");
    expect(rankTrades(text).slice(0, 2)).toEqual(["Joiner", "Window fitter"]);
  });

  it("uses Window fitter as the next trade when a window job also matches carpentry", () => {
    expect(rankTrades("timber sash window")).toEqual([
      "Joiner",
      "Window fitter",
      "Carpenter",
    ]);
    expect(nextTrade("Joiner")).toBe("Window fitter");
    expect(nextTrade("Carpenter")).toBeNull();
  });

  it("does not turn ordinary carpentry into window fitting", () => {
    expect(inferTrade("broken wardrobe door hinge")).toBe("Carpenter");
    expect(rankTrades("wooden cupboard drawer")).toEqual(["Carpenter"]);
  });

  it("keeps an explicitly named window fitter", () => {
    expect(inferTrade("book a window fitter for Tuesday")).toBe("Window fitter");
  });
});

describe("buildTitle", () => {
  it("combines trade, short address, and lead phrase", () => {
    expect(
      buildTitle(
        "Plumber",
        "12 Rosebank Road, Manchester",
        "Kitchen tap leaking. Worse at night.",
      ),
    ).toBe("Plumber request — 12 Rosebank Road: Kitchen tap leaking");
  });

  it("falls back to General and Site", () => {
    expect(buildTitle(null, "", "")).toBe("General request — Site");
  });
});

describe("buildWishTitle", () => {
  it("keeps the bare item name with no request prefix", () => {
    expect(
      buildWishTitle(
        "LOVEVOOK Laptop Handbag for Women, Large Tote\nSee photos and video.",
      ),
    ).toBe("LOVEVOOK Laptop Handbag for Women, Large Tote");
  });

  it("returns empty when there is no item text", () => {
    expect(buildWishTitle("  \n ")).toBe("");
  });

  it("truncates a long item name", () => {
    expect(buildWishTitle("A".repeat(200))).toBe("A".repeat(120));
  });
});

describe("initialRequestTitle", () => {
  it("prefers the manual title", () => {
    expect(initialRequestTitle("wishlist", "My Thing", "66 Paul Street")).toBe(
      "My Thing",
    );
  });

  it("labels an untitled wishlist job as a wish", () => {
    expect(initialRequestTitle("wishlist", null, "66 Paul Street")).toBe(
      "New wish — 66 Paul Street",
    );
  });

  it("keeps the request label for repairs and unknown types", () => {
    expect(initialRequestTitle("repair", null, "66 Paul Street")).toBe(
      "New request — 66 Paul Street",
    );
    expect(initialRequestTitle(null, null, "66 Paul Street")).toBe(
      "New request — 66 Paul Street",
    );
  });
});
