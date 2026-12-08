const bcrypt = require("bcryptjs");
const { pool, isValidUuid } = require("../db");

function toSafeUser(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    username: row.username,
    email: row.email,
  };
}

async function findByUsername(username) {
  const { rows } = await pool.query(
    "SELECT id, username, email, password_hash FROM users WHERE username = $1",
    [username]
  );
  return rows[0] || null;
}

async function findById(id) {
  if (!isValidUuid(id)) return null;
  const { rows } = await pool.query(
    "SELECT id, username, email FROM users WHERE id = $1",
    [id]
  );
  return rows[0] || null;
}

async function findFirst() {
  const { rows } = await pool.query(
    "SELECT id, username, email FROM users ORDER BY created_at ASC LIMIT 1"
  );
  return rows[0] ? toSafeUser(rows[0]) : null;
}

async function register({ username, email, password }) {
  if (!username || !email || !password) {
    throw new Error("Username, email, and password are required.");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const { rows } = await pool.query(
      `INSERT INTO users (username, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, username, email`,
      [username.trim(), email.trim(), passwordHash]
    );
    return toSafeUser(rows[0]);
  } catch (err) {
    if (err.code === "23505") {
      throw new Error("A user with that username or email already exists.");
    }
    throw err;
  }
}

async function verifyPassword(user, password) {
  if (!user || !user.password_hash) return false;
  return bcrypt.compare(password, user.password_hash);
}

module.exports = {
  toSafeUser,
  findByUsername,
  findById,
  findFirst,
  register,
  verifyPassword,
};
