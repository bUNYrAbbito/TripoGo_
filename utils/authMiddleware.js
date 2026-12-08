const { isValidUuid } = require("../db");
const Listing = require("../models/listing");
const Review = require("../models/review");

module.exports.isLoggedIn = (req, res, next) => {
  if (!req.isAuthenticated()) {
    req.session.redirectUrl = req.originalUrl;
    req.flash("error", "You must be signed in first!");
    return res.redirect("/login");
  }
  next();
};

module.exports.saveRedirectUrl = (req, res, next) => {
  if (req.session.redirectUrl) {
    res.locals.redirectUrl = req.session.redirectUrl;
    delete req.session.redirectUrl;
  }
  next();
};

module.exports.isAuthor = async (req, res, next) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listing");
  }
  const listing = await Listing.findById(id);
  if (!listing) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listing");
  }
  if (!listing.ownerId || listing.ownerId !== req.user._id) {
    req.flash("error", "You do not have permission to do that!");
    return res.redirect(`/listing/${id}/show`);
  }
  next();
};

module.exports.reviewAuthor = async (req, res, next) => {
  const { id, reviewId } = req.params;
  if (!isValidUuid(reviewId)) {
    req.flash("error", "Review not found!");
    return res.redirect(`/listing/${id}/show`);
  }
  const foundReview = await Review.findById(reviewId);
  if (!foundReview) {
    req.flash("error", "Review not found!");
    return res.redirect(`/listing/${id}/show`);
  }
  if (!foundReview.authorId || foundReview.authorId !== req.user._id) {
    req.flash("error", "You do not have permission to do that!");
    return res.redirect(`/listing/${id}/show`);
  }
  next();
};
