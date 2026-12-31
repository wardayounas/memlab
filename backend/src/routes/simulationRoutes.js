const express = require("express");
const { simulate, compare, sweep } = require("../controllers/simulationController");
const requireAuth = require("../middleware/auth");
const { simulationLimit } = require("../middleware/rateLimit");
const validate = require("../middleware/validate");
const schemas = require("../utils/schemas");

const router = express.Router();

router.use(requireAuth, simulationLimit);
router.post("/", validate(schemas.simulation), simulate);
router.post("/compare", validate(schemas.comparison), compare);
router.post("/sweep", validate(schemas.sweep), sweep);

module.exports = router;
