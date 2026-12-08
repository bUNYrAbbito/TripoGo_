const { isValidUuid } = require("../db");
const Listing = require("../models/listing");
const ExpressError = require("../Error/error");
const { uploadToSupabase, deleteFromSupabase } = require("../cloudconfig");

module.exports.index = async (req, res) => {
  const searchQuery = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const allListings = await Listing.findAllWithAvgRating(searchQuery);
  res.render("listing/index", { allListings, searchQuery });
};

module.exports.createListing = async (req, res) => {
  res.render("listing/new");
};

module.exports.createListingPost = async (req, res) => {
  if (!req.file) {
    req.flash("error", "Please upload an image for the listing.");
    return res.redirect("/listing/new");
  }

  const image = await uploadToSupabase(req.file);
  const { title, description, price, location, country } = req.body.listing;

  await Listing.create({
    title,
    description,
    price,
    location,
    country,
    image,
    ownerId: req.user._id,
  });

  req.flash("success", "Successfully created a new listing!");
  res.redirect("/listing");
};

module.exports.showListing = async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new ExpressError(404, "Listing not found");
  }

  const listing = await Listing.findByIdWithDetails(id);
  if (!listing) {
    throw new ExpressError(404, "Listing not found");
  }

  res.render("listing/show", { listing, avgRating: listing.avgRating });
};

module.exports.editListing = async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new ExpressError(404, "Listing not found");
  }

  const listing = await Listing.findById(id);
  if (!listing) {
    throw new ExpressError(404, "Listing not found");
  }

  res.render("listing/edit", { listing });
};

module.exports.editListingPost = async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id);
  if (!listing) {
    throw new ExpressError(404, "Listing not found");
  }

  const { title, description, price, location, country } = req.body.listing;
  let newImage = null;

  if (req.file) {
    newImage = await uploadToSupabase(req.file);
    await deleteFromSupabase(listing.image?.filename);
  }

  await Listing.updateById(id, {
    title,
    description,
    price,
    location,
    country,
    image: newImage,
  });

  req.flash("success", "Successfully updated listing!");
  res.redirect(`/listing/${id}/show`);
};

module.exports.deleteListing = async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id);
  if (!listing) {
    throw new ExpressError(404, "Listing not found");
  }

  await deleteFromSupabase(listing.image?.filename);
  await Listing.deleteById(id);
  req.flash("success", "Successfully deleted listing!");
  res.redirect("/listing");
};
