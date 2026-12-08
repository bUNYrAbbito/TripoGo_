// ====================== IMPORTS ======================
require("dotenv").config(); // Load environment variables from .env file
const express = require("express");
const path = require("path");
const methodOverride = require("method-override");
const engine = require("ejs-mate");
const session = require("express-session");
const pgSession = require("connect-pg-simple")(session);
const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;

const { pool, initSchema } = require("./db");
const listingRoutes = require("./routes/listing");
const reviewRoutes = require("./routes/reviews");
const userRouter = require("./routes/user");
const User = require("./models/User");
const ExpressError = require("./Error/error");

// ====================== ENV CHECK ======================
const isVercel = Boolean(process.env.VERCEL);
const sessionSecret = process.env.SESSION_SECRET || "tripogo-dev-secret-change-in-prod";

// ====================== APP SETUP ======================
const app = express();

if (isVercel || process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// ====================== VIEW ENGINE SETUP ======================
app.engine("ejs", engine);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ====================== MIDDLEWARE ======================
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.use(methodOverride("_method"));

// Ensure PostgreSQL schema is initialized once per process/cold start
let schemaPromise = null;
async function ensureSchema() {
  if (!process.env.DATABASE_URL) {
    throw new ExpressError(
      500,
      "DATABASE_URL is not configured. Please add DATABASE_URL in environment variables."
    );
  }
  if (!schemaPromise) {
    schemaPromise = initSchema().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}

app.use(async (req, res, next) => {
  try {
    await ensureSchema();
    next();
  } catch (err) {
    next(err);
  }
});

// ====================== SESSION & FLASH SETUP ======================
const store = pool
  ? new pgSession({
      pool,
      tableName: "user_sessions",
      createTableIfMissing: true,
    })
  : undefined;

if (store) {
  store.on("error", function (error) {
    console.error("Session store error:", error);
  });
}

const sessionOptions = {
  store,
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    httpOnly: true,
    sameSite: "lax",
    secure: isVercel || process.env.NODE_ENV === "production",
  },
};

app.use(session(sessionOptions));
app.use(flash());

// ====================== PASSPORT CONFIG ======================
app.use(passport.initialize());
app.use(passport.session());

passport.use(
  new LocalStrategy(async (username, password, done) => {
    try {
      const user = await User.findByUsername(username);
      if (!user) {
        return done(null, false, { message: "Invalid username or password." });
      }
      const isMatch = await User.verifyPassword(user, password);
      if (!isMatch) {
        return done(null, false, { message: "Invalid username or password." });
      }
      return done(null, User.toSafeUser(user));
    } catch (err) {
      return done(err);
    }
  })
);

passport.serializeUser((user, done) => {
  done(null, user._id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user ? User.toSafeUser(user) : false);
  } catch (err) {
    done(err);
  }
});

// Middleware to pass flash messages and user to all templates
app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.currentUser = req.user || null;
  res.locals.searchQuery = typeof req.query.q === "string" ? req.query.q : "";
  next();
});

// ====================== ROUTES ======================
app.get("/", (req, res) => {
  res.redirect("/listing");
});

app.use("/listing", listingRoutes);
app.use("/listing/:id/reviews", reviewRoutes);
app.use("/", userRouter);

// ====================== ERROR HANDLING ======================
app.all("*", (req, res, next) => {
  next(new ExpressError(404, "Page Not Found"));
});

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  const statusCode = err.statusCode || 500;
  const message = err.message || "Something went wrong!";
  if (statusCode >= 500) {
    console.error("Server Error:", err);
  }
  res.status(statusCode).render("error", { message, statusCode });
});

// ====================== START LOCAL SERVER ======================
const PORT = process.env.PORT || 8081;

if (require.main === module && !isVercel) {
  if (!process.env.DATABASE_URL) {
    console.error(
      "❌ Missing DATABASE_URL in .env file. Please add your Supabase PostgreSQL connection string (see .env.example) and restart."
    );
    process.exit(1);
  }

  ensureSchema()
    .then(() => {
      console.log("✅ Connected to Supabase PostgreSQL & verified schema");
      app.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}/listing`);
      });
    })
    .catch((err) => {
      console.error("❌ Failed to initialize database:", err.message);
      process.exit(1);
    });
}

module.exports = app;
