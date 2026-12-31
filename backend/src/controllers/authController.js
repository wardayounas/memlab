const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");
const { jwtSecret } = require("../config/auth");
const HttpError = require("../utils/httpError");

const UNIQUE_VIOLATION = "23505";

function session(user) {
  return {
    token: jwt.sign({ id: user.id }, jwtSecret, { expiresIn: "12h" }),
    user: { id: user.id, name: user.name, email: user.email },
  };
}

async function register(req, res) {
  const { name, email, password } = req.body;
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const { rows } = await pool.query(
      "INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email",
      [name, email, passwordHash]
    );
    res.status(201).json(session(rows[0]));
  } catch (error) {
    if (error.code === UNIQUE_VIOLATION) throw new HttpError(409, "An account with this email already exists.");
    throw error;
  }
}

async function login(req, res) {
  const { email, password } = req.body;
  const { rows } = await pool.query("SELECT id, name, email, password_hash FROM users WHERE email = $1", [email]);
  const user = rows[0];

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new HttpError(401, "Incorrect email or password.");
  }
  res.json(session(user));
}

async function me(req, res) {
  const { rows } = await pool.query("SELECT id, name, email FROM users WHERE id = $1", [req.user.id]);
  if (!rows[0]) throw new HttpError(401, "This account no longer exists.");
  res.json({ user: rows[0] });
}

module.exports = { register, login, me };
