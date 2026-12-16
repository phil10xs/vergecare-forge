import { afterEach, describe, expect, it, vi } from "vitest";
import { createGrant, verifyGrant } from "./grant";

describe("browser grants", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("round-trips when the API token is configured", () => {
    vi.stubEnv("VERGECARE_API_TOKEN", "test-token");
    const created = createGrant();
    expect(created).not.toBeNull();
    expect(verifyGrant(created!.grant)).toBe(true);
  });

  it("rejects a tampered signature", () => {
    vi.stubEnv("VERGECARE_API_TOKEN", "test-token");
    const created = createGrant()!;
    const tampered = created.grant.slice(0, -1) + "0";
    expect(verifyGrant(tampered)).toBe(false);
  });

  it("rejects an expired grant", () => {
    vi.stubEnv("VERGECARE_API_TOKEN", "test-token");
    expect(verifyGrant("v1.1.deadbeef")).toBe(false);
  });

  it("refuses to mint without a configured token", () => {
    vi.stubEnv("VERGECARE_API_TOKEN", "");
    expect(createGrant()).toBeNull();
    expect(verifyGrant("v1.9999999999.abc")).toBe(false);
  });
});
