const { isValidUuid } = require("../db");
const Review = require("../models/review");
const Listing = require("../models/listing");
const ExpressError = require("../Error/error");

module.exports.reviewCreate = async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new ExpressError(404, "Listing not found");
  }

  const listing = await Listing.findById(id);
  if (!listing) {
    throw new ExpressError(404, "Listing not found");
  }

  const { comment, rating } = req.body.review;
  await Review.create({
    listingId: id,
    authorId: req.user._id,
    comment,
    rating,
  });

  req.flash("success", "Successfully created a new review!");
  res.redirect(`/listing/${id}/show`);
};

module.exports.reviewDelete = async (req, res) => {
  const { id, reviewId } = req.params;
  await Review.deleteById(reviewId, id);
  req.flash("success", "Successfully deleted review!");
  res.redirect(`/listing/${id}/show`);
};
