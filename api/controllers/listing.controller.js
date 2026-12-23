import mongoose from "mongoose";
import Listing from "../models/listing.model.js";
import { errorHandler } from "../utils/error.js";
import { buildListingQuery } from "../utils/listingQuery.js";

const EDITABLE_FIELDS = [
  "name",
  "description",
  "address",
  "regularPrice",
  "discountPrice",
  "bathrooms",
  "bedrooms",
  "furnished",
  "parking",
  "type",
  "offer",
  "imageUrls",
];

const pickListingFields = (body) => {
  const data = {};
  for (const key of EDITABLE_FIELDS) {
    if (body[key] !== undefined) data[key] = body[key];
  }
  if (data.offer === false) data.discountPrice = 0;
  return data;
};

const validateListing = (data) => {
  if (data.type && !["rent", "sale"].includes(data.type))
    return "Type must be rent or sale";
  if (data.imageUrls && (!Array.isArray(data.imageUrls) || data.imageUrls.length < 1))
    return "Add at least one image";
  if (data.imageUrls && data.imageUrls.length > 6) return "You can add at most 6 images";
  if (data.offer && Number(data.discountPrice) >= Number(data.regularPrice))
    return "Discounted price must be lower than the regular price";
  return null;
};

const findOwnedListing = async (req, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    next(errorHandler(404, "Listing not found"));
    return null;
  }
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    next(errorHandler(404, "Listing not found"));
    return null;
  }
  if (req.user.id !== String(listing.userRef)) {
    next(errorHandler(403, "You can only change your own listings"));
    return null;
  }
  return listing;
};

export const createListing = async (req, res, next) => {
  try {
    const data = pickListingFields(req.body);
    const problem = validateListing({ ...data, imageUrls: data.imageUrls || [] });
    if (problem) return next(errorHandler(400, problem));
    // The owner always comes from the signed-in session, never the request body.
    const listing = await Listing.create({ ...data, userRef: req.user.id });
    return res.status(201).json(listing);
  } catch (error) {
    next(error);
  }
};

export const deleteListing = async (req, res, next) => {
  try {
    const listing = await findOwnedListing(req, next);
    if (!listing) return;
    await Listing.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: "Listing deleted" });
  } catch (error) {
    next(error);
  }
};

export const updateListing = async (req, res, next) => {
  try {
    const listing = await findOwnedListing(req, next);
    if (!listing) return;
    const data = pickListingFields(req.body);
    const problem = validateListing({ ...listing.toObject(), ...data });
    if (problem) return next(errorHandler(400, problem));
    const updatedListing = await Listing.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true,
    });
    res.status(200).json(updatedListing);
  } catch (error) {
    next(error);
  }
};

export const getListing = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return next(errorHandler(404, "Listing not found"));
    }
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      return next(errorHandler(404, "Listing not found"));
    }
    res.status(200).json(listing);
  } catch (error) {
    next(error);
  }
};

export const getListings = async (req, res, next) => {
  try {
    const { filter, sort, limit, startIndex } = buildListingQuery(req.query);
    const listings = await Listing.find(filter).sort(sort).skip(startIndex).limit(limit);
    return res.status(200).json(listings);
  } catch (error) {
    next(error);
  }
};

export const getSimilarListings = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return next(errorHandler(404, "Listing not found"));
    }
    const listing = await Listing.findById(req.params.id);
    if (!listing) return next(errorHandler(404, "Listing not found"));

    const similar = await Listing.find({
      _id: { $ne: listing._id },
      type: listing.type,
      bedrooms: { $gte: Math.max(listing.bedrooms - 1, 1), $lte: listing.bedrooms + 1 },
    })
      .sort({ createdAt: -1 })
      .limit(4);
    res.status(200).json(similar);
  } catch (error) {
    next(error);
  }
};

export const getListingStats = async (req, res, next) => {
  try {
    const [totals] = await Listing.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          forRent: { $sum: { $cond: [{ $eq: ["$type", "rent"] }, 1, 0] } },
          forSale: { $sum: { $cond: [{ $eq: ["$type", "sale"] }, 1, 0] } },
          offers: { $sum: { $cond: ["$offer", 1, 0] } },
        },
      },
    ]);
    res.status(200).json(totals || { total: 0, forRent: 0, forSale: 0, offers: 0 });
  } catch (error) {
    next(error);
  }
};
