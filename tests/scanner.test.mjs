import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { formatReport, scanProject } from "../src/scanner.mjs";

const execFileAsync = promisify(execFile);
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const brokenRoot = path.join(projectRoot, "fixtures", "broken");
const fixedRoot = path.join(projectRoot, "fixtures", "fixed");

let broken;
let fixed;

test.before(async () => {
  [broken, fixed] = await Promise.all([
    scanProject(brokenRoot),
    scanProject(fixedRoot),
  ]);
});

function issue(report, id) {
  return report.issues.find((item) => item.id === id);
}

test("detects required environment-name mismatches", () => {
  assert.deepEqual(issue(broken, "ENV_NAME_MISMATCH")?.details.missing, [
    "API_BASE_URL",
    "PUBLIC_ORIGIN",
  ]);
});

test("detects credential-like values in deployable env files", () => {
  assert.deepEqual(
    issue(broken, "COMMITTED_SECRET")?.details.exposed.map(({ key }) => key),
    ["SESSION_SECRET", "PRIVATE_API_TOKEN"],
  );
});

test("detects a missing configured build output", () => {
  assert.equal(issue(broken, "BUILD_OUTPUT_MISSING")?.status, "fail");
});

test("detects a missing Node start target", () => {
  assert.equal(issue(broken, "START_TARGET_MISSING")?.details.nodeTarget, "missing-server.mjs");
});

test("detects a missing SPA fallback rewrite", () => {
  assert.equal(issue(broken, "SPA_REWRITE_MISSING")?.status, "fail");
});

test("detects wildcard CORS", () => {
  assert.deepEqual(issue(broken, "CORS_WILDCARD")?.details.corsOrigins, ["*"]);
});

test("detects a missing health endpoint", () => {
  assert.equal(issue(broken, "HEALTH_ENDPOINT_MISSING")?.details.healthPath, "/healthz");
});

test("the corrected fixture passes every deployment check", () => {
  assert.equal(fixed.ok, true);
  assert.equal(fixed.issues.length, 0);
  assert.equal(fixed.checks.length, 8);
});

test("example placeholder credentials are not reported as committed secrets", () => {
  assert.equal(issue(fixed, "COMMITTED_SECRET"), undefined);
});

test("CLI returns machine-readable pass evidence for the corrected fixture", async () => {
  const { stdout } = await execFileAsync(
    process.execPath,
    [path.join(projectRoot, "bin", "deploy-doctor.mjs"), fixedRoot, "--json"],
  );
  const report = JSON.parse(stdout);
  assert.equal(report.ok, true);
  assert.match(formatReport(report), /Deploy Doctor: PASS/);
});
