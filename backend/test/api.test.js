const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const migrate = require("../database/migrate");
const app = require("../src/app");
const pool = require("../src/config/db");

const stamp = Date.now();
const emails = [`amna.${stamp}@example.com`, `bilal.${stamp}@example.com`];
const password = "correct horse";
const belady = { module: "replacement", algorithm: "fifo", frames: 3, references: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5] };
const allocation = {
  module: "allocation",
  algorithm: "first_fit",
  memorySize: 100,
  operations: [{ type: "allocate", process: "P1", size: 40 }],
};

let server;
let amna;
let bilal;

async function call(method, path, { token, body, raw } = {}) {
  const response = await fetch(`http://localhost:${server.address().port}/api${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: raw ?? (body && JSON.stringify(body)),
  });
  return { status: response.status, data: response.status === 204 ? null : await response.json() };
}

before(async () => {
  await migrate();
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const [first, second] = await Promise.all(
    emails.map((email) => call("POST", "/auth/register", { body: { name: "Test", email, password } }))
  );
  amna = first.data.token;
  bilal = second.data.token;
});

after(async () => {
  await pool.query("DELETE FROM users WHERE email = ANY($1)", [emails]);
  await pool.end();
  server.close();
});

test("health covers the database and the engine", async () => {
  const { status, data } = await call("GET", "/health");
  assert.equal(status, 200);
  assert.deepEqual(data, { status: "ok", database: "ok", core: "ok" });
});

test("accounts can log in and passwords are never returned", async () => {
  const login = await call("POST", "/auth/login", { body: { email: emails[0].toUpperCase(), password } });
  assert.equal(login.status, 200);
  assert.deepEqual(Object.keys(login.data.user), ["id", "name", "email"]);

  const me = await call("GET", "/auth/me", { token: login.data.token });
  assert.equal(me.data.user.email, emails[0]);
});

test("bad credentials and repeated emails are refused", async () => {
  const wrong = await call("POST", "/auth/login", { body: { email: emails[0], password: "wrong password" } });
  assert.equal(wrong.status, 401);
  const repeated = await call("POST", "/auth/register", { body: { name: "Test", email: emails[0], password } });
  assert.equal(repeated.status, 409);
  const short = await call("POST", "/auth/register", { body: { name: "Test", email: "x@example.com", password: "short" } });
  assert.equal(short.status, 400);
});

test("simulations need a valid token", async () => {
  assert.equal((await call("POST", "/simulations", { body: { workload: belady } })).status, 401);
  assert.equal((await call("GET", "/scenarios", { token: "not-a-token" })).status, 401);
});

test("malformed workloads are rejected with a reason", async () => {
  const bad = [
    { ...belady, frames: 0 },
    { ...belady, references: [] },
    { ...belady, references: [1, -2] },
    { ...belady, algorithm: "random" },
    { ...allocation, memorySize: undefined },
    { ...allocation, operations: [{ type: "allocate", process: "P1; rm", size: 5 }] },
    { module: "paging", pageSize: 1000, tlbSize: 2, pageTable: [1], addresses: [0] },
  ];
  for (const workload of bad) {
    const { status, data } = await call("POST", "/simulations", { token: amna, body: { workload } });
    assert.equal(status, 400, JSON.stringify(workload));
    assert.ok(data.error);
  }
  assert.equal((await call("POST", "/simulations", { token: amna, raw: "{oops" })).status, 400);
  assert.equal((await call("POST", "/simulations", { token: amna, raw: `"${"x".repeat(200000)}"` })).status, 413);
});

test("compare runs every algorithm on the same workload", async () => {
  const replacement = await call("POST", "/simulations/compare", { token: amna, body: { workload: belady } });
  assert.deepEqual(
    replacement.data.traces.map((trace) => [trace.algorithm, trace.summary.faults]),
    [["fifo", 9], ["lru", 10], ["optimal", 7], ["clock", 9]]
  );
  const fits = await call("POST", "/simulations/compare", { token: amna, body: { workload: allocation } });
  assert.equal(fits.data.traces.length, 4);
});

test("the frame sweep marks Belady's anomaly", async () => {
  const { data } = await call("POST", "/simulations/sweep", { token: amna, body: { workload: belady } });
  assert.deepEqual(data.points.map((point) => point.faults), [12, 12, 9, 10, 5, 5]);
  assert.deepEqual(data.points.filter((point) => point.anomaly).map((point) => point.frames), [4]);
});

test("a scenario and its runs are stored and private to their owner", async () => {
  const created = await call("POST", "/scenarios", { token: amna, body: { name: "Belady", workload: belady } });
  assert.equal(created.status, 201);
  const path = `/scenarios/${created.data.scenario.id}`;

  const run = await call("POST", `${path}/runs`, { token: amna });
  assert.equal(run.status, 201);
  assert.equal(run.data.run.trace.summary.faults, 9);

  const updated = { name: "Belady 4", workload: { ...belady, frames: 4 } };
  assert.equal((await call("PUT", path, { token: amna, body: updated })).data.scenario.name, "Belady 4");
  await call("POST", `${path}/runs`, { token: amna });

  const { data } = await call("GET", path, { token: amna });
  assert.deepEqual(data.runs.map((item) => item.summary.faults), [10, 9]);

  const first = await call("GET", `${path}/runs/${run.data.run.id}`, { token: amna });
  assert.equal(first.data.run.workload.frames, 3);
  assert.equal(first.data.run.trace.steps.length, 12);

  const listed = await call("GET", "/scenarios", { token: amna });
  assert.equal(listed.data.scenarios.find((item) => item.name === "Belady 4").runs, 2);

  assert.equal((await call("GET", path, { token: bilal })).status, 404);
  assert.equal((await call("PUT", path, { token: bilal, body: updated })).status, 404);
  assert.equal((await call("POST", `${path}/runs`, { token: bilal })).status, 404);
  assert.equal((await call("GET", `${path}/runs/${run.data.run.id}`, { token: bilal })).status, 404);
  assert.equal((await call("DELETE", path, { token: bilal })).status, 404);
  assert.deepEqual((await call("GET", "/scenarios", { token: bilal })).data.scenarios, []);

  assert.equal((await call("DELETE", path, { token: amna })).status, 204);
  assert.equal((await call("GET", path, { token: amna })).status, 404);
  assert.equal((await call("GET", "/scenarios/abc", { token: amna })).status, 404);
});
