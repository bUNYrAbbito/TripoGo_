const Joi = require("joi");

const listingSchema = Joi.object({
  listing: Joi.object({
    title: Joi.string().trim().min(1).max(100).required(),
    description: Joi.string().trim().min(1).max(1000).required(),
    price: Joi.number().min(0).required(),
    country: Joi.string().trim().min(1).required(),
    location: Joi.string().trim().min(1).required(),
    image: Joi.object({
      url: Joi.string().allow("", null),
      filename: Joi.string().allow("", null),
    }).optional(),
  }).required(),
});

const reviewSchema = Joi.object({
  review: Joi.object({
    rating: Joi.number().min(1).max(5).required(),
    comment: Joi.string().trim().min(1).required(),
  }).required(),
});

module.exports = { listingSchema, reviewSchema };
