const fs = require("node:fs");
const path = require("node:path");
const pool = require("../src/config/db");

const folder = path.join(__dirname, "migrations");

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(323)");
    await client.query("CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY)");

    const { rows } = await client.query("SELECT name FROM migrations");
    const applied = new Set(rows.map((row) => row.name));

    for (const name of fs.readdirSync(folder).sort()) {
      if (applied.has(name)) continue;
      await client.query(fs.readFileSync(path.join(folder, name), "utf8"));
      await client.query("INSERT INTO migrations (name) VALUES ($1)", [name]);
      console.log(`Applied ${name}`);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

module.exports = migrate;

if (require.main === module) {
  migrate()
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
