const express = require("express");
const pool = require("../config/db");
const runCore = require("../utils/runCore");

const router = express.Router();
const probe = { module: "replacement", algorithm: "fifo", frames: 1, references: [1] };

const check = (work) => work.then(() => "ok", () => "down");

router.get("/", async (req, res) => {
  const [database, core] = await Promise.all([check(pool.query("SELECT 1")), check(runCore(probe))]);
  const healthy = database === "ok" && core === "ok";
  res.status(healthy ? 200 : 503).json({ status: healthy ? "ok" : "down", database, core });
});

module.exports = router;
