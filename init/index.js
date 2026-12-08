const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const { pool, initSchema } = require("../db");
const initdata = require("./data");
const Listing = require("../models/listing");
const User = require("../models/User");

async function initDB() {
  if (!process.env.DATABASE_URL) {
    console.error("❌ Missing DATABASE_URL in .env file.");
    process.exit(1);
  }

  try {
    await initSchema();
    console.log("Connected to Supabase PostgreSQL & verified schema");

    let ownerUser = await User.findFirst();
    if (!ownerUser) {
      ownerUser = await User.register({
        username: "demo",
        email: "demo@tripogo.com",
        password: process.env.DEMO_USER_PASSWORD || "Demo@1234",
      });
      console.log("Created default demo user (username: demo)");
    }

    await Listing.seedAll(initdata.data, ownerUser._id);
    console.log(`DB initialized with ${initdata.data.length} listings`);
  } catch (err) {
    console.error("DB Initialization Error:", err.message);
    process.exitCode = 1;
  } finally {
    if (pool) {
      await pool.end();
    }
  }
}

initDB();
