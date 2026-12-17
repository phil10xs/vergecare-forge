import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";
import { installBridge } from "../fixtures/bridge";

// Mirrors the Meta-demo video flow: two narrated walkthrough clips in,
// defects + trades + snag list out, then Jira work orders.
const API_BASE = process.env.VC_API_BASE ?? "http://localhost:3003";
const MASTER_TOKEN = process.env.VC_API_TOKEN ?? "";
const CLIPS_DIR =
  process.env.VC_CLIPS_DIR ??
  "/Users/igbobaphilip/Projects/vergesnag-demo/public/videos/guide";
const ARTIFACTS = join(__dirname, "..", "artifacts");

test.beforeAll(() => {
  if (!MASTER_TOKEN) throw new Error("Set VC_API_TOKEN to the local API master token.");
  mkdirSync(ARTIFACTS, { recursive: true });
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript(installBridge, { apiBase: API_BASE, masterToken: MASTER_TOKEN });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "New inspection" })).toBeVisible();
});

test("validates an empty submission", async ({ page }) => {
  await page.getByRole("button", { name: "Analyse inspection" }).click();
  await expect(page.getByText("Enter the property address.")).toBeVisible();
});

test("garden + mould clips become snag items and Jira work orders", async ({ page }) => {
  test.setTimeout(600_000);
  await page.getByPlaceholder("12 Acacia Avenue, Flat 3").fill("66 Paul Street, London");
  await page
    .locator('input[type="file"]')
    .setInputFiles([join(CLIPS_DIR, "repair-garden.mp4"), join(CLIPS_DIR, "repair-mould.mp4")]);
  await expect(page.getByText("repair-garden.mp4")).toBeVisible();
  await expect(page.getByText("repair-mould.mp4")).toBeVisible();
  await page.screenshot({ path: join(ARTIFACTS, "01-form.png") });

  await page.getByRole("button", { name: "Analyse inspection" }).click();
  await expect(page.getByText(/AI is analysing the inspection/)).toBeVisible({ timeout: 60_000 });

  // Results — the core of the demo video.
  await expect(page.getByText("Inspection result")).toBeVisible({ timeout: 480_000 });
  const inspectionId = ((await page.locator(".inspection-id").textContent()) ?? "").replace(
    "Inspection ",
    "",
  ).trim();
  expect(inspectionId).toMatch(/^[0-9a-f-]{36}$/i);
  writeFileSync(join(ARTIFACTS, "inspection-id.txt"), inspectionId);

  const defects = page.locator("article.defect");
  await expect(defects).toHaveCount(2);
  await expect(page.locator(".badge.severity-high, .badge.severity-medium, .badge.severity-low").first()).toBeVisible();
  const snags = page.locator("ol.snags > li");
  await expect(snags.first()).toBeVisible({ timeout: 30_000 });
  expect(await snags.count()).toBeGreaterThanOrEqual(1);
  await page.screenshot({ path: join(ARTIFACTS, "02-results.png"), fullPage: true });

  // Jira card (mocked resolver — asserts UI wiring, not Jira itself).
  await expect(page.locator('select[aria-label="Jira project"] option')).toHaveCount(1);
  await page.getByRole("button", { name: "Create Jira work orders" }).click();
  const issues = page.locator("ul.issues li a");
  await expect(issues).toHaveCount(2);
  await expect(issues.first()).toContainText(/MAINT-\d+/);
  await expect(page.getByText(/attached as evidence|linked on each issue/)).toBeVisible();
  await page.screenshot({ path: join(ARTIFACTS, "03-jira.png"), fullPage: true });
});
