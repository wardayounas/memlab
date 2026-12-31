const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const runCore = require("../src/utils/runCore");
const { simulation } = require("../src/utils/schemas");

const samples = path.join(__dirname, "../../tests/samples");
const readSample = (name) => JSON.parse(fs.readFileSync(path.join(samples, name), "utf8"));
const belady = readSample("belady-3-frames.json");

async function withFakeCore(script, work) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "memlab-"));
  const file = path.join(folder, "core");
  fs.writeFileSync(file, `#!/bin/sh\n${script}\n`, { mode: 0o755 });
  const { CORE_PATH, CORE_TIMEOUT_MS } = process.env;
  process.env.CORE_PATH = file;
  process.env.CORE_TIMEOUT_MS = "300";
  try {
    await work();
  } finally {
    for (const [key, value] of Object.entries({ CORE_PATH, CORE_TIMEOUT_MS })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    fs.rmSync(folder, { recursive: true });
  }
}

test("the engine returns a trace for every sample the API accepts", async () => {
  for (const name of fs.readdirSync(samples)) {
    const workload = readSample(name);
    assert.ok(simulation.safeParse({ workload }).success, name);
    const trace = await runCore(workload);
    assert.equal(trace.module, workload.module);
    assert.ok(trace.steps.every((step) => step.explanation), name);
  }
});

test("FIFO gives 9 faults with 3 frames and 10 with 4", async () => {
  assert.equal((await runCore(belady)).summary.faults, 9);
  assert.equal((await runCore({ ...belady, frames: 4 })).summary.faults, 10);
});

test("the engine rejects bad input that skips API validation", async () => {
  await assert.rejects(runCore({ ...belady, frames: 0 }), { status: 422, message: /"frames" must be/ });
  await assert.rejects(runCore({ module: "disk" }), { status: 422 });
});

test("a missing engine is reported as unavailable", async () => {
  const { CORE_PATH } = process.env;
  process.env.CORE_PATH = "/missing/memlab";
  await assert.rejects(runCore(belady), { status: 503 });
  if (CORE_PATH) process.env.CORE_PATH = CORE_PATH;
  else delete process.env.CORE_PATH;
});

test("a stuck engine is stopped", () =>
  withFakeCore("exec sleep 5", () => assert.rejects(runCore(belady), { status: 504 })));

test("a crash or broken output is an internal error", async () => {
  await withFakeCore("exit 1", () => assert.rejects(runCore(belady), /exited with 1/));
  await withFakeCore("echo nonsense", () => assert.rejects(runCore(belady), /invalid JSON/));
});
