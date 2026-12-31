const jwt = require("jsonwebtoken");
const { jwtSecret } = require("../config/auth");
const HttpError = require("../utils/httpError");

function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) throw new HttpError(401, "Please log in.");

  try {
    req.user = { id: jwt.verify(token, jwtSecret, { algorithms: ["HS256"] }).id };
  } catch {
    throw new HttpError(401, "Your session has expired. Please log in again.");
  }
  next();
}

module.exports = requireAuth;
