const pool = require("../config/db");
const HttpError = require("../utils/httpError");
const runCore = require("../utils/runCore");

const FIELDS = "id, name, module, workload, created_at, updated_at";

async function findScenario(req) {
  const { rows } = await pool.query(`SELECT ${FIELDS} FROM scenarios WHERE id = $1 AND user_id = $2`, [
    req.params.id,
    req.user.id,
  ]);
  if (!rows[0]) throw new HttpError(404, "Scenario not found.");
  return rows[0];
}

async function list(req, res) {
  const { rows } = await pool.query(
    `SELECT s.id, s.name, s.module, s.workload ->> 'algorithm' AS algorithm, s.updated_at,
            COUNT(r.id)::int AS runs
     FROM scenarios s LEFT JOIN runs r ON r.scenario_id = s.id
     WHERE s.user_id = $1
     GROUP BY s.id ORDER BY s.updated_at DESC, s.id DESC`,
    [req.user.id]
  );
  res.json({ scenarios: rows });
}

async function create(req, res) {
  const { name, workload } = req.body;
  const { rows } = await pool.query(
    `INSERT INTO scenarios (user_id, name, module, workload) VALUES ($1, $2, $3, $4) RETURNING ${FIELDS}`,
    [req.user.id, name, workload.module, workload]
  );
  res.status(201).json({ scenario: rows[0] });
}

async function get(req, res) {
  const scenario = await findScenario(req);
  const { rows } = await pool.query(
    `SELECT id, workload ->> 'algorithm' AS algorithm, trace -> 'summary' AS summary, created_at
     FROM runs WHERE scenario_id = $1 ORDER BY created_at DESC, id DESC`,
    [scenario.id]
  );
  res.json({ scenario, runs: rows });
}

async function update(req, res) {
  const { name, workload } = req.body;
  const { rows } = await pool.query(
    `UPDATE scenarios SET name = $1, module = $2, workload = $3, updated_at = NOW()
     WHERE id = $4 AND user_id = $5 RETURNING ${FIELDS}`,
    [name, workload.module, workload, req.params.id, req.user.id]
  );
  if (!rows[0]) throw new HttpError(404, "Scenario not found.");
  res.json({ scenario: rows[0] });
}

async function remove(req, res) {
  const { rowCount } = await pool.query("DELETE FROM scenarios WHERE id = $1 AND user_id = $2", [
    req.params.id,
    req.user.id,
  ]);
  if (rowCount === 0) throw new HttpError(404, "Scenario not found.");
  res.status(204).end();
}

async function run(req, res) {
  const scenario = await findScenario(req);
  const trace = await runCore(scenario.workload);
  const { rows } = await pool.query(
    "INSERT INTO runs (scenario_id, workload, trace) VALUES ($1, $2, $3) RETURNING id, created_at",
    [scenario.id, scenario.workload, trace]
  );
  res.status(201).json({ run: { ...rows[0], workload: scenario.workload, trace } });
}

async function getRun(req, res) {
  const { rows } = await pool.query(
    `SELECT r.id, r.workload, r.trace, r.created_at
     FROM runs r JOIN scenarios s ON s.id = r.scenario_id
     WHERE r.id = $1 AND s.id = $2 AND s.user_id = $3`,
    [req.params.runId, req.params.id, req.user.id]
  );
  if (!rows[0]) throw new HttpError(404, "Saved run not found.");
  res.json({ run: rows[0] });
}

module.exports = { list, create, get, update, remove, run, getRun };
