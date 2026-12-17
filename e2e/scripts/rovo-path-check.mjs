/**
 * Rovo data-path check: calls the same fetchInspection() the Rovo actions
 * use (forge-app/src/index.js handlers) against the local API, for the
 * inspection the browser run just created (e2e/artifacts/inspection-id.txt).
 *
 * The handlers themselves need the Forge runtime, so this verifies their
 * exact data dependency instead. Run after `npx playwright test`.
 */
import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { fetchInspection } from "../../forge-app/src/vergecare.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const id = readFileSync(join(root, "artifacts", "inspection-id.txt"), "utf8").trim();
if (!process.env.VERGECARE_API_BASE || !process.env.VERGECARE_API_TOKEN) {
  throw new Error("Set VERGECARE_API_BASE and VERGECARE_API_TOKEN.");
}
const inspection = await fetchInspection(id);
const defects = inspection.defects ?? [];
console.log(`inspection ${inspection.id}: ${inspection.title ?? "(untitled)"}`);
console.log(`status=${inspection.status} trade=${inspection.trade} severity=${inspection.severity}`);
console.log(`defects=${defects.length} checklist=${(inspection.checklist ?? []).length}`);
for (const d of defects) {
  console.log(`- [${d.trade ?? "?"}] ${(d.description ?? d.transcript ?? "").slice(0, 100)}`);
}
if (defects.length !== 2) throw new Error(`Expected 2 defects, got ${defects.length}.`);
if (!defects.every((d) => d.description || d.transcript)) {
  throw new Error("A defect is missing AI findings.");
}
console.log("Rovo data path OK: get-inspection-details would answer from this payload.");
