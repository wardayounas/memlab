const fs = require("node:fs");
const path = require("node:path");
const bcrypt = require("bcryptjs");
const pool = require("../src/config/db");
const runCore = require("../src/utils/runCore");

const samples = process.env.SAMPLES_PATH || path.join(__dirname, "../../tests/samples");
const DEMO_EMAIL = "demo@memlab.test";
const SCENARIOS = [
  ["Textbook holes", "textbook-holes.json"],
  ["External fragmentation", "fragmentation.json"],
  ["Address translation with a TLB", "address-translation.json"],
  ["Textbook reference string", "reference-string.json"],
  ["Belady's anomaly, 4 frames", "belady-4-frames.json"],
  ["Belady's anomaly, 3 frames", "belady-3-frames.json"],
];

async function seed() {
  if (!process.env.DEMO_PASSWORD) return console.log("DEMO_PASSWORD is not set, skipping the demo account");

  const passwordHash = await bcrypt.hash(process.env.DEMO_PASSWORD, 12);
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash) VALUES ('Demo Student', $1, $2)
     ON CONFLICT (email) DO NOTHING RETURNING id`,
    [DEMO_EMAIL, passwordHash]
  );
  if (!rows[0]) return console.log("Demo account already exists");

  for (const [name, file] of SCENARIOS) {
    const workload = JSON.parse(fs.readFileSync(path.join(samples, file), "utf8"));
    const trace = await runCore(workload);
    const scenario = await pool.query(
      "INSERT INTO scenarios (user_id, name, module, workload) VALUES ($1, $2, $3, $4) RETURNING id",
      [rows[0].id, name, workload.module, workload]
    );
    await pool.query("INSERT INTO runs (scenario_id, workload, trace) VALUES ($1, $2, $3)", [
      scenario.rows[0].id,
      workload,
      trace,
    ]);
  }
  console.log(`Created ${DEMO_EMAIL} with ${SCENARIOS.length} scenarios`);
}

seed()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
