const express = require("express");
const helmet = require("helmet");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const authRoutes = require("./routes/authRoutes");
const healthRoutes = require("./routes/healthRoutes");
const scenarioRoutes = require("./routes/scenarioRoutes");
const simulationRoutes = require("./routes/simulationRoutes");

const app = express();

app.set("trust proxy", "loopback, uniquelocal");
app.use(helmet());
app.use(express.json({ limit: "100kb" }));

app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/simulations", simulationRoutes);
app.use("/api/scenarios", scenarioRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
