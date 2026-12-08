const express = require("express");
const router = express.Router();
const passport = require("passport");

const User = require("../models/User");
const catchAsync = require("../utils/catchAsync");
const { saveRedirectUrl } = require("../utils/authMiddleware");

// ====================== SIGNUP ROUTES ======================
router.get("/signup", (req, res) => {
  res.render("user/signup");
});

router.post(
  "/signup",
  catchAsync(async (req, res, next) => {
    try {
      const { username, email, password } = req.body;
      const registeredUser = await User.register({ username, email, password });
      req.login(registeredUser, (err) => {
        if (err) {
          return next(err);
        }
        req.flash("success", "Welcome to TripoGo!");
        res.redirect("/listing");
      });
    } catch (err) {
      req.flash("error", err.message);
      res.redirect("/signup");
    }
  })
);

// ====================== LOGIN ROUTES ======================
router.get("/login", (req, res) => {
  res.render("user/login");
});

router.post(
  "/login",
  saveRedirectUrl,
  passport.authenticate("local", {
    failureRedirect: "/login",
    failureFlash: true,
  }),
  (req, res) => {
    req.flash("success", "Welcome back!");
    const redirectUrl = res.locals.redirectUrl || "/listing";
    res.redirect(redirectUrl);
  }
);

// ====================== LOGOUT ROUTE ======================
router.get("/logout", (req, res, next) => {
  req.logout((err) => {
    if (err) {
      return next(err);
    }
    req.flash("success", "Goodbye!");
    res.redirect("/listing");
  });
});

module.exports = router;
