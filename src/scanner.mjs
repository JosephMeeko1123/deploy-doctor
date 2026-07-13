import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";

const SENSITIVE_KEY = /(secret|token|password|private[_-]?key|api[_-]?key)/i;
const PLACEHOLDER_VALUE = /^(change[_-]?me|example|placeholder|your[_-]|<|\$\{|fixture[_-]?only)/i;

async function exists(target) {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

function parseEnv(source) {
  const entries = new Map();
  for (const line of source.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const match = trimmed.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;
    entries.set(match[1], match[2].replace(/^['"]|['"]$/g, ""));
  }
  return entries;
}

function check(id, ok, message, details = {}) {
  return { id, status: ok ? "pass" : "fail", message, details };
}

async function readJson(target) {
  return JSON.parse(await readFile(target, "utf8"));
}

export async function scanProject(projectRoot) {
  const root = path.resolve(projectRoot);
  const configPath = path.join(root, "deploy.json");
  const packagePath = path.join(root, "package.json");
  const envExamplePath = path.join(root, ".env.example");

  if (!(await exists(configPath))) {
    const missing = check(
      "DEPLOY_CONFIG_MISSING",
      false,
      "deploy.json is required for a reproducible cutover review.",
    );
    return { root, ok: false, checks: [missing], issues: [missing] };
  }

  const [config, packageJson, envExample] = await Promise.all([
    readJson(configPath),
    readJson(packagePath),
    readFile(envExamplePath, "utf8"),
  ]);
  const documentedEnv = parseEnv(envExample);
  const requiredEnv = Array.isArray(config.requiredEnv) ? config.requiredEnv : [];
  const missingEnv = requiredEnv.filter((name) => !documentedEnv.has(name));

  const checks = [];
  checks.push(check(
    "ENV_NAME_MISMATCH",
    missingEnv.length === 0,
    missingEnv.length === 0
      ? "Every required environment name is documented."
      : `Missing documented environment names: ${missingEnv.join(", ")}.`,
    { required: requiredEnv, missing: missingEnv },
  ));

  const rootEntries = await readdir(root, { withFileTypes: true });
  const deployableEnvFiles = rootEntries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => name === ".env" || (name.startsWith(".env.") && !name.endsWith(".example")));
  const exposed = [];
  for (const name of deployableEnvFiles) {
    const values = parseEnv(await readFile(path.join(root, name), "utf8"));
    for (const [key, value] of values) {
      if (SENSITIVE_KEY.test(key) && value !== "" && !PLACEHOLDER_VALUE.test(value)) {
        exposed.push({ file: name, key });
      }
    }
  }
  checks.push(check(
    "COMMITTED_SECRET",
    exposed.length === 0,
    exposed.length === 0
      ? "No credential-like values were found in deployable environment files."
      : `Credential-like values found in ${exposed.map(({ file, key }) => `${file}:${key}`).join(", ")}.`,
    { exposed },
  ));

  const buildOutput = typeof config.buildOutput === "string" ? config.buildOutput : "";
  const buildOutputExists = buildOutput !== "" && await exists(path.join(root, buildOutput));
  checks.push(check(
    "BUILD_OUTPUT_MISSING",
    buildOutputExists,
    buildOutputExists
      ? `Build output exists at ${buildOutput}.`
      : `Configured build output is missing: ${buildOutput || "<unset>"}.`,
    { buildOutput },
  ));

  const startCommand = typeof config.startCommand === "string" ? config.startCommand : "";
  const nodeTarget = startCommand.match(/(?:^|\s)node\s+([^\s]+)/)?.[1] ?? null;
  const startTargetExists = nodeTarget !== null && await exists(path.join(root, nodeTarget));
  checks.push(check(
    "START_TARGET_MISSING",
    startTargetExists,
    startTargetExists
      ? `Start target exists: ${nodeTarget}.`
      : `Node start target is missing or unsupported: ${startCommand || "<unset>"}.`,
    { startCommand, nodeTarget },
  ));

  const packageBuild = packageJson.scripts?.build;
  const buildCommandDeclared =
    typeof config.buildCommand === "string" &&
    config.buildCommand.length > 0 &&
    (config.buildCommand !== "npm run build" || typeof packageBuild === "string");
  checks.push(check(
    "BUILD_COMMAND_MISSING",
    buildCommandDeclared,
    buildCommandDeclared
      ? `Build command is declared: ${config.buildCommand}.`
      : "The configured build command does not resolve to a package script.",
    { buildCommand: config.buildCommand ?? null },
  ));

  const spaRewrite = config.spaRewrite === true;
  checks.push(check(
    "SPA_REWRITE_MISSING",
    spaRewrite,
    spaRewrite
      ? "SPA fallback rewrite is enabled."
      : "SPA fallback rewrite is not enabled.",
  ));

  const corsOrigins = Array.isArray(config.corsOrigins) ? config.corsOrigins : [];
  const safeCors = corsOrigins.length > 0 && !corsOrigins.includes("*") && corsOrigins.every((origin) => /^https:\/\//.test(origin));
  checks.push(check(
    "CORS_WILDCARD",
    safeCors,
    safeCors
      ? `CORS is bound to ${corsOrigins.join(", ")}.`
      : "CORS must use one or more explicit HTTPS origins, never wildcard access.",
    { corsOrigins },
  ));

  const healthPath = typeof config.healthPath === "string" ? config.healthPath : "";
  let healthDeclared = false;
  if (startTargetExists && healthPath.startsWith("/")) {
    const serverSource = await readFile(path.join(root, nodeTarget), "utf8");
    healthDeclared = serverSource.includes(healthPath);
  }
  checks.push(check(
    "HEALTH_ENDPOINT_MISSING",
    healthDeclared,
    healthDeclared
      ? `Health endpoint is declared at ${healthPath}.`
      : `Health endpoint is not implemented at ${healthPath || "<unset>"}.`,
    { healthPath },
  ));

  const issues = checks.filter(({ status }) => status === "fail");
  return { root, ok: issues.length === 0, checks, issues };
}

export function formatReport(report) {
  const lines = [
    `Deploy Doctor: ${report.ok ? "PASS" : "BLOCKED"}`,
    `Project: ${report.root}`,
    "",
  ];
  for (const item of report.checks) {
    lines.push(`${item.status === "pass" ? "PASS" : "FAIL"} ${item.id}: ${item.message}`);
  }
  lines.push("", `${report.issues.length} blocker(s).`);
  return lines.join("\n");
}
