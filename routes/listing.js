const express = require("express");
const router = express.Router();

const catchAsync = require("../utils/catchAsync");
const ExpressError = require("../Error/error");
const { listingSchema } = require("../joi");
const { isLoggedIn, isAuthor } = require("../utils/authMiddleware");
const contListing = require("../controller/listing");
const { upload } = require("../cloudconfig");

// Middleware to validate listing data using Joi schema
const validateListing = (req, res, next) => {
  const { error } = listingSchema.validate(req.body);
  if (error) {
    return next(new ExpressError(400, error.details[0].message));
  }
  next();
};

// Index & Create routes
router
  .route("/")
  .get(catchAsync(contListing.index))
  .post(
    isLoggedIn,
    upload.single("listing[image]"),
    validateListing,
    catchAsync(contListing.createListingPost)
  );

// New listing form
router.get("/new", isLoggedIn, catchAsync(contListing.createListing));

// Show specific listing
router.get("/:id/show", catchAsync(contListing.showListing));

// Edit listing form
router.get("/:id/edit", isLoggedIn, isAuthor, catchAsync(contListing.editListing));

// Update listing
router.put(
  "/:id",
  isLoggedIn,
  isAuthor,
  upload.single("listing[image]"),
  validateListing,
  catchAsync(contListing.editListingPost)
);

// Delete listing
router.delete("/:id", isLoggedIn, isAuthor, catchAsync(contListing.deleteListing));

module.exports = router;
