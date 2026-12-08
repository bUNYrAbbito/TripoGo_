const express = require("express");
const router = express.Router({ mergeParams: true });
const catchAsync = require("../utils/catchAsync");
const ExpressError = require("../Error/error");
const { reviewSchema } = require("../joi");
const { isLoggedIn, reviewAuthor } = require("../utils/authMiddleware");
const contReview = require("../controller/review");

const validateReview = (req, res, next) => {
  const { error } = reviewSchema.validate(req.body);
  if (error) {
    return next(new ExpressError(400, error.details[0].message));
  }
  next();
};

// Create review
router.post(
  "/",
  isLoggedIn,
  validateReview,
  catchAsync(contReview.reviewCreate)
);

// Delete review
router.delete(
  "/:reviewId",
  isLoggedIn,
  reviewAuthor,
  catchAsync(contReview.reviewDelete)
);

module.exports = router;
