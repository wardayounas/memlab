const { spawn } = require("node:child_process");
const path = require("node:path");
const HttpError = require("./httpError");

const DEFAULT_PATH = path.join(__dirname, "../../../cpp-core/build/memlab");
const INVALID_INPUT = 2;

function runCore(workload) {
  const corePath = process.env.CORE_PATH || DEFAULT_PATH;
  const timeout = Number(process.env.CORE_TIMEOUT_MS) || 5000;

  return new Promise((resolve, reject) => {
    const child = spawn(corePath, { timeout, killSignal: "SIGKILL" });
    const output = [];
    const diagnostics = [];

    child.stdout.on("data", (chunk) => output.push(chunk));
    child.stderr.on("data", (chunk) => diagnostics.push(chunk));
    child.stdin.on("error", () => {});

    child.on("error", (error) => {
      console.error("Could not start the engine:", error.message);
      reject(new HttpError(503, "The simulation engine is not available."));
    });

    child.on("close", (code, signal) => {
      const message = Buffer.concat(diagnostics).toString().trim();

      if (signal === "SIGKILL") {
        return reject(new HttpError(504, "The simulation took too long and was stopped."));
      }
      if (code === INVALID_INPUT) return reject(new HttpError(422, message));
      if (code !== 0) return reject(new Error(`Engine exited with ${code ?? signal}: ${message}`));

      try {
        resolve(JSON.parse(Buffer.concat(output).toString()));
      } catch {
        reject(new Error("Engine returned invalid JSON."));
      }
    });

    child.stdin.end(JSON.stringify(workload));
  });
}

module.exports = runCore;
