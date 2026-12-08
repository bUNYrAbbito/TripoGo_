const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isValidUuid(id) {
  return typeof id === "string" && UUID_REGEX.test(id);
}

const connectionString = process.env.DATABASE_URL;
const isLocalDb = !connectionString || /localhost|127\.0\.0\.1/i.test(connectionString);

const pool = connectionString
  ? new Pool({
      connectionString,
      ssl: isLocalDb ? false : { rejectUnauthorized: false },
    })
  : null;

async function initSchema() {
  if (!pool) {
    throw new Error("DATABASE_URL is not configured.");
  }
  const schemaPath = path.join(__dirname, "schema.sql");
  const sql = fs.readFileSync(schemaPath, "utf8");
  await pool.query(sql);
}

module.exports = {
  pool,
  initSchema,
  isValidUuid,
};
