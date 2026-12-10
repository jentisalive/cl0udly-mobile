import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { evaluate } from "./preflight.mjs";

const exec = promisify(execFile);
const sources = JSON.parse(await readFile(new URL("./sources.json", import.meta.url)));

async function api(endpoint) {
  try {
    const { stdout } = await exec("gh", ["api", endpoint], {
      maxBuffer: 32 * 1024 * 1024,
      timeout: 120_000,
    });
    return { status: "available", body: JSON.parse(stdout) };
  } catch (error) {
    let body;
    try { body = JSON.parse(error.stdout); } catch { /* Non-API failure. */ }
    return {
      status: String(body?.status) === "404" ? "missing" : "unknown",
      evidence: body?.message ?? "GitHub request failed; check authentication, connectivity and rate limits.",
    };
  }
}

const [tree, webkit, releases] = await Promise.all([
  api(`repos/${sources.bun.repository}/git/trees/${sources.bun.commit}?recursive=1`),
  api(`repos/${sources.webkitRepository}`),
  api(`repos/${sources.referenceApp.repository}/releases?per_page=100`),
]);
const toolchain = sources.bun.requiredDeviceToolchain;
const treeComplete = tree.status === "available" && !tree.body.truncated;
const deviceToolchain = tree.body?.tree?.some((entry) => entry.path === toolchain);
const inputs = [
  {
    name: "Bun iOS device toolchain required by pi-ios build-deps.sh",
    status: deviceToolchain ? "available" : treeComplete ? "missing" : "unknown",
    evidence: deviceToolchain ? toolchain : treeComplete
      ? `${toolchain} absent from complete pinned Git tree`
      : tree.evidence ?? "Git tree truncated",
    url: `https://github.com/${sources.bun.repository}/tree/${sources.bun.commit}/cmake/toolchains`,
  },
  {
    name: "WebKit source repository referenced by pi-ios build-deps.sh",
    status: webkit.status,
    evidence: webkit.status === "available" ? "Repository accessible" : webkit.evidence,
    url: `https://github.com/${sources.webkitRepository}`,
  },
];
const report = {
  checkedAt: new Date().toISOString(),
  host: process.platform,
  sources,
  ...evaluate(inputs),
  inputs,
  vendorReleases: {
    status: releases.status,
    count: releases.body?.length ?? null,
    assets: releases.body?.flatMap((release) => release.assets.map((asset) => asset.name)) ?? [],
    note: "An empty inventory means the documented prebuilt fallback is unavailable to this request.",
  },
  notAttempted: [
    "JavaScriptCore or Bun compilation (source prerequisites not established)",
    "OpenCode startup, HTTP health, sessions or model calls",
    "RootHide process spawning, trust or filesystem access",
    "IPA/TIPA packaging, signing or installation",
  ],
};
const output = resolve(process.argv[2] ?? fileURLToPath(new URL("../../docs/ios-spike/preflight.json", import.meta.url)));
await mkdir(dirname(output), { recursive: true });
await writeFile(output, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
console.log(`Evidence: ${output}`);
// A source-ready result is still not a passing runtime test.
process.exitCode = report.canCompile ? 0 : 2;
