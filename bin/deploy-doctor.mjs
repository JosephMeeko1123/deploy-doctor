#!/usr/bin/env node

import path from "node:path";
import { formatReport, scanProject } from "../src/scanner.mjs";

const args = process.argv.slice(2);
const json = args.includes("--json");
const target = args.find((argument) => !argument.startsWith("--")) ?? ".";
const report = await scanProject(path.resolve(target));

process.stdout.write(json
  ? `${JSON.stringify(report, null, 2)}\n`
  : `${formatReport(report)}\n`);
process.exitCode = report.ok ? 0 : 1;
