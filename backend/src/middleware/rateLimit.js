const { rateLimit } = require("express-rate-limit");

const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  message: { error: "Too many failed attempts. Try again in 15 minutes." },
});

const simulationLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  keyGenerator: (req) => String(req.user.id),
  message: { error: "Too many simulations. Wait a minute and try again." },
});

module.exports = { loginLimit, simulationLimit };
