const express = require("express");
const scenarios = require("../controllers/scenarioController");
const requireAuth = require("../middleware/auth");
const { simulationLimit } = require("../middleware/rateLimit");
const validate = require("../middleware/validate");
const HttpError = require("../utils/httpError");
const schemas = require("../utils/schemas");

const router = express.Router();

function checkId(req, res, next, value) {
  if (!/^\d{1,9}$/.test(value)) throw new HttpError(404, "Not found.");
  next();
}

router.use(requireAuth);
router.param("id", checkId);
router.param("runId", checkId);

router.get("/", scenarios.list);
router.post("/", validate(schemas.scenario), scenarios.create);
router.get("/:id", scenarios.get);
router.put("/:id", validate(schemas.scenario), scenarios.update);
router.delete("/:id", scenarios.remove);
router.post("/:id/runs", simulationLimit, scenarios.run);
router.get("/:id/runs/:runId", scenarios.getRun);

module.exports = router;
