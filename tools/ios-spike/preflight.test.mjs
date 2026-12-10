import { test } from "node:test";
import assert from "node:assert/strict";

// Removing a required input, or treating an API failure as availability,
// must prevent this experiment from advancing to compilation.
async function evaluate(inputs) {
  const module = await import("./preflight.mjs").catch(() => null);
  assert.ok(module, "The source preflight evaluator is not implemented");
  return module.evaluate(inputs);
}

test("a missing device toolchain blocks compilation", async () => {
  const result = await evaluate([
    { name: "device toolchain", status: "missing", evidence: "pinned tree" },
  ]);
  assert.equal(result.canCompile, false);
  assert.equal(result.blockers.length, 1);
});

test("an unknown API result never counts as available", async () => {
  const result = await evaluate([
    { name: "WebKit", status: "unknown", evidence: "HTTP 403" },
  ]);
  assert.equal(result.canCompile, false);
});

test("all required inputs must be present before compilation", async () => {
  const result = await evaluate([
    { name: "toolchain", status: "available", evidence: "pinned tree" },
    { name: "WebKit", status: "available", evidence: "repository" },
  ]);
  assert.equal(result.canCompile, true);
  assert.deepEqual(result.blockers, []);
  assert.equal(result.runtimeVerified, false);
});

test("an empty inventory is not proof of readiness", async () => {
  const result = await evaluate([]);
  assert.equal(result.canCompile, false);
});
