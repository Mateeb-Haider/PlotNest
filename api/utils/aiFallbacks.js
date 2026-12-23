// Rule-based versions of the AI features. Used when no AI credentials are
// configured, or when the AI call fails, so the app keeps working.

const parseAmount = (raw, suffix) => {
  let n = Number(String(raw).replace(/,/g, ""));
  const s = (suffix || "").toLowerCase();
  if (s === "k") n *= 1_000;
  if (s === "m" || s === "mil" || s === "million") n *= 1_000_000;
  if (s === "lac" || s === "lakh") n *= 100_000;
  if (s === "crore" || s === "cr") n *= 10_000_000;
  return Number.isFinite(n) ? n : undefined;
};

const AMOUNT = String.raw`\$?\s*([\d,.]+)\s*(k|m|mil|million|lac|lakh|crore|cr)?\b`;

const STOP_WORDS = new Set(
  "a an the i me my we want need looking for find show with and or in near at around to of under below over above less more than max min maximum minimum budget price cheap cheapest affordable expensive luxury house houses home homes apartment apartments flat flats place places property properties plot plots room rooms bed beds bedroom bedrooms bath baths bathroom bathrooms br rent rental renting lease buy buying sale sell purchase furnished unfurnished parking garage offer offers deal deals discount discounted month monthly per please some any that is are which has have good nice new".split(
    " "
  )
);

export const parseSearchQuery = (text = "") => {
  const q = text.toLowerCase();
  const filters = {};

  if (/\b(rent|rents|rental|rentals|renting|lease|leasing|tenant)\b/.test(q)) filters.type = "rent";
  else if (/\b(buy|buying|sale|purchase|purchasing|own)\b/.test(q)) filters.type = "sale";

  const beds = q.match(/(\d+)\s*(?:\+\s*)?(?:bed|beds|bedroom|bedrooms|br|bhk)\b/);
  if (beds) filters.bedrooms = Number(beds[1]);
  const baths = q.match(/(\d+)\s*(?:\+\s*)?(?:bath|baths|bathroom|bathrooms)\b/);
  if (baths) filters.bathrooms = Number(baths[1]);

  const max = q.match(new RegExp(String.raw`(?:under|below|less than|max(?:imum)?|up to|within|budget(?: of)?)\s*` + AMOUNT));
  if (max) filters.maxPrice = parseAmount(max[1], max[2]);
  const min = q.match(new RegExp(String.raw`(?:over|above|more than|min(?:imum)?|at least|from)\s*` + AMOUNT));
  if (min) filters.minPrice = parseAmount(min[1], min[2]);

  if (/\bunfurnished\b/.test(q)) {
    // leave furnished unset
  } else if (/\bfurnished\b/.test(q)) filters.furnished = true;
  if (/\b(parking|garage)\b/.test(q)) filters.parking = true;
  if (/\b(offer|offers|deal|deals|discount|discounted)\b/.test(q)) filters.offer = true;

  if (/\b(cheap|cheapest|affordable|lowest)\b/.test(q)) {
    filters.sort = "regularPrice";
    filters.order = "asc";
  } else if (/\b(luxury|expensive|premium)\b/.test(q)) {
    filters.sort = "regularPrice";
    filters.order = "desc";
  }

  // Whatever is left (usually a place name) becomes the keyword search.
  const location = q.match(/\b(?:in|near|at|around)\s+([a-z][a-z\s-]{1,40}?)(?=\s+(?:with|under|below|for|that|which|over|above|and|budget)\b|[,.!?]|$)/);
  if (location) {
    filters.searchTerm = location[1].trim();
  } else {
    const words = q
      .replace(new RegExp(AMOUNT, "g"), " ")
      .split(/[^a-z-]+/)
      .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
    if (words.length) filters.searchTerm = words.slice(0, 3).join(" ");
  }

  return filters;
};

export const describeFilters = (filters) => {
  const parts = [];
  if (filters.bedrooms) parts.push(`${filters.bedrooms}+ bedrooms`);
  if (filters.bathrooms) parts.push(`${filters.bathrooms}+ bathrooms`);
  parts.push(filters.type === "rent" ? "for rent" : filters.type === "sale" ? "for sale" : "to rent or buy");
  if (filters.searchTerm) parts.push(`matching "${filters.searchTerm}"`);
  if (filters.maxPrice) parts.push(`under $${filters.maxPrice.toLocaleString("en-US")}`);
  if (filters.minPrice) parts.push(`over $${filters.minPrice.toLocaleString("en-US")}`);
  if (filters.furnished) parts.push("furnished");
  if (filters.parking) parts.push("with parking");
  if (filters.offer) parts.push("on offer");
  return `Homes ${parts.join(", ")}`;
};

export const templateDescription = (l) => {
  const kind = l.type === "sale" ? "for sale" : "for rent";
  const beds = `${l.bedrooms} bedroom${Number(l.bedrooms) > 1 ? "s" : ""}`;
  const baths = `${l.bathrooms} bathroom${Number(l.bathrooms) > 1 ? "s" : ""}`;
  const extras = [l.furnished && "fully furnished", l.parking && "a dedicated parking spot"].filter(Boolean);
  const area = l.address ? ` in ${String(l.address).split(",")[0]}` : "";
  const name = `${l.bedrooms}-Bed ${l.furnished ? "Furnished " : ""}Home${area}`.slice(0, 62);
  const description =
    `A well-kept home ${kind}${area} with ${beds} and ${baths}. ` +
    (l.furnished ? "It comes fully furnished" + (l.parking ? " and includes a dedicated parking spot. " : ". ") : l.parking ? "It includes a dedicated parking spot. " : "") +
    (l.notes ? `${String(l.notes).trim()} ` : "") +
    `Get in touch to arrange a viewing.`;
  const highlights = [beds, baths, ...extras].slice(0, 5);
  return { name, description, highlights };
};

export const median = (values) => {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
};

export const ruleInsights = (listing, stats) => {
  const price = listing.offer ? listing.discountPrice : listing.regularPrice;
  let priceVerdict = "fair";
  if (stats.median) {
    if (price < stats.median * 0.9) priceVerdict = "great value";
    else if (price > stats.median * 1.15) priceVerdict = "premium";
  }
  const highlights = [];
  if (listing.offer) highlights.push(`Discounted by $${(listing.regularPrice - listing.discountPrice).toLocaleString("en-US")}`);
  if (listing.furnished) highlights.push("Move-in ready: comes furnished");
  if (listing.parking) highlights.push("Includes a parking spot");
  if (listing.bathrooms >= listing.bedrooms) highlights.push("A bathroom for every bedroom");
  const considerations = [];
  if (!listing.parking) considerations.push("No dedicated parking");
  if (!listing.furnished) considerations.push("Unfurnished, so budget for furniture");
  if (priceVerdict === "premium") considerations.push("Priced above similar listings");
  return {
    summary: `${listing.bedrooms}-bedroom home ${listing.type === "rent" ? "for rent" : "for sale"} at ${listing.address}.`,
    highlights: highlights.length ? highlights : ["Straightforward, no-frills listing"],
    considerations: considerations.length ? considerations : ["Ask the owner about recent upkeep"],
    bestFor: listing.bedrooms >= 3 ? "Families" : listing.bedrooms === 2 ? "Couples or small families" : "Singles or couples",
    priceVerdict,
  };
};
