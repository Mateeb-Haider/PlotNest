// Builds the MongoDB filter, sort and paging for listing searches.
// Shared by the listings endpoint and the AI assistant's search tool.

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isTrue = (value) => value === true || value === "true";

const toNumber = (value) => {
  if (value === undefined || value === null || value === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
};

const SORTABLE_FIELDS = new Set(["createdAt", "regularPrice", "bedrooms"]);

export const buildListingQuery = (params = {}) => {
  const filter = {};

  if (isTrue(params.offer)) filter.offer = true;
  if (isTrue(params.furnished)) filter.furnished = true;
  if (isTrue(params.parking)) filter.parking = true;
  if (params.type === "rent" || params.type === "sale") filter.type = params.type;

  const searchTerm = String(params.searchTerm || "").trim();
  if (searchTerm) {
    const regex = { $regex: escapeRegex(searchTerm), $options: "i" };
    filter.$or = [{ name: regex }, { address: regex }, { description: regex }];
  }

  const minPrice = toNumber(params.minPrice);
  const maxPrice = toNumber(params.maxPrice);
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.regularPrice = {};
    if (minPrice !== undefined) filter.regularPrice.$gte = minPrice;
    if (maxPrice !== undefined) filter.regularPrice.$lte = maxPrice;
  }

  const bedrooms = toNumber(params.bedrooms);
  if (bedrooms) filter.bedrooms = { $gte: bedrooms };
  const bathrooms = toNumber(params.bathrooms);
  if (bathrooms) filter.bathrooms = { $gte: bathrooms };

  const sortField = SORTABLE_FIELDS.has(params.sort) ? params.sort : "createdAt";
  const order = params.order === "asc" ? 1 : -1;

  const limit = Math.min(Math.max(parseInt(params.limit) || 9, 1), 50);
  const startIndex = Math.max(parseInt(params.startIndex) || 0, 0);

  return { filter, sort: { [sortField]: order, _id: order }, limit, startIndex };
};
