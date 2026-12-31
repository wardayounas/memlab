const express = require("express");
const { register, login, me } = require("../controllers/authController");
const requireAuth = require("../middleware/auth");
const { loginLimit } = require("../middleware/rateLimit");
const validate = require("../middleware/validate");
const schemas = require("../utils/schemas");

const router = express.Router();

router.post("/register", loginLimit, validate(schemas.register), register);
router.post("/login", loginLimit, validate(schemas.login), login);
router.get("/me", requireAuth, me);

module.exports = router;
