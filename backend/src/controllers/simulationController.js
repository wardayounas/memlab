const runCore = require("../utils/runCore");
const { ALGORITHMS, MAX_FRAMES } = require("../utils/schemas");

async function simulate(req, res) {
  res.json({ trace: await runCore(req.body.workload) });
}

async function compare(req, res) {
  const { workload } = req.body;
  const traces = await Promise.all(
    ALGORITHMS[workload.module].map((algorithm) => runCore({ ...workload, algorithm }))
  );
  res.json({ traces });
}

async function sweep(req, res) {
  const { workload } = req.body;
  const pages = new Set(workload.references).size;
  const counts = Array.from({ length: Math.min(pages + 1, MAX_FRAMES) }, (_, i) => i + 1);
  const traces = await Promise.all(counts.map((frames) => runCore({ ...workload, frames })));

  res.json({
    points: traces.map((trace, i) => ({
      frames: trace.frames,
      faults: trace.summary.faults,
      anomaly: i > 0 && trace.summary.faults > traces[i - 1].summary.faults,
    })),
  });
}

module.exports = { simulate, compare, sweep };
