import mongoose from "mongoose";
import { z } from "zod";
import Listing from "../models/listing.model.js";
import { errorHandler } from "../utils/error.js";
import { buildListingQuery } from "../utils/listingQuery.js";
import { aiEnabled, generateStructured, runToolConversation } from "../utils/ai.js";
import {
  describeFilters,
  median,
  parseSearchQuery,
  ruleInsights,
  templateDescription,
} from "../utils/aiFallbacks.js";

const withFallback = async (label, aiFn, fallbackFn) => {
  if (!aiEnabled()) return { ...(await fallbackFn()), ai: false };
  try {
    return { ...(await aiFn()), ai: true };
  } catch (error) {
    console.error(`AI ${label} failed, using fallback:`, error.message);
    return { ...(await fallbackFn()), ai: false };
  }
};

const cleanFilters = (filters) =>
  Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v !== null && v !== undefined && v !== "" && v !== false)
  );

const comparableStats = async ({ type, bedrooms, excludeId }) => {
  const query = { type };
  if (bedrooms) query.bedrooms = { $gte: Math.max(Number(bedrooms) - 1, 1), $lte: Number(bedrooms) + 1 };
  if (excludeId) query._id = { $ne: excludeId };
  const comps = await Listing.find(query).select("regularPrice discountPrice offer bedrooms").limit(200);
  const prices = comps.map((c) => (c.offer ? c.discountPrice : c.regularPrice));
  return {
    count: comps.length,
    median: median(prices),
    min: prices.length ? Math.min(...prices) : null,
    max: prices.length ? Math.max(...prices) : null,
  };
};

const listingFacts = (l) =>
  [
    `Type: ${l.type === "sale" ? "for sale" : "for rent (price is per month)"}`,
    l.name && `Title: ${l.name}`,
    l.address && `Address: ${l.address}`,
    `Bedrooms: ${l.bedrooms}`,
    `Bathrooms: ${l.bathrooms}`,
    `Furnished: ${l.furnished ? "yes" : "no"}`,
    `Parking: ${l.parking ? "yes" : "no"}`,
    l.regularPrice && `Regular price: $${l.regularPrice}`,
    l.offer && `Discounted price: $${l.discountPrice}`,
    l.description && `Owner's description: ${l.description}`,
    l.notes && `Owner's notes: ${l.notes}`,
  ]
    .filter(Boolean)
    .join("\n");

// ---------- 1. Natural-language search ----------

const SearchFilters = z.object({
  searchTerm: z.string().nullable().describe("Place name or keyword to match, or null"),
  type: z.enum(["rent", "sale"]).nullable(),
  bedrooms: z.number().int().nullable().describe("Minimum bedrooms"),
  bathrooms: z.number().int().nullable().describe("Minimum bathrooms"),
  minPrice: z.number().nullable(),
  maxPrice: z.number().nullable(),
  furnished: z.boolean().nullable(),
  parking: z.boolean().nullable(),
  offer: z.boolean().nullable(),
  sort: z.enum(["createdAt", "regularPrice"]).nullable(),
  order: z.enum(["asc", "desc"]).nullable(),
  summary: z.string().describe("One short sentence describing what is being searched for"),
});

export const aiSearch = async (req, res, next) => {
  try {
    const query = String(req.body.query || "").trim().slice(0, 500);
    if (!query) return next(errorHandler(400, "Describe what you're looking for"));

    const result = await withFallback(
      "search",
      async () => {
        const parsed = await generateStructured({
          schema: SearchFilters,
          effort: "low",
          system:
            "You turn a home-seeker's request into search filters for a property listing site. " +
            "Rent prices are monthly; sale prices are totals, in US dollars. Convert shorthand like 2k or 1.5m to numbers. " +
            "Set a filter only when the request asks for it; otherwise use null. Put place names in searchTerm.",
          prompt: query,
        });
        const { summary, ...filters } = parsed;
        return { filters: cleanFilters(filters), summary };
      },
      () => {
        const filters = parseSearchQuery(query);
        return { filters, summary: describeFilters(filters) };
      }
    );

    const { filter, sort } = buildListingQuery({ ...result.filters, limit: 12 });
    const listings = await Listing.find(filter).sort(sort).limit(12);
    res.json({ ...result, listings });
  } catch (error) {
    next(error);
  }
};

// ---------- 2. Listing description writer ----------

const DescriptionResult = z.object({
  name: z.string().describe("Listing title, 10 to 60 characters"),
  description: z.string().describe("Two short paragraphs, 80 to 150 words total"),
  highlights: z.array(z.string()).describe("3 to 5 short selling points"),
});

export const aiDescribe = async (req, res, next) => {
  try {
    const l = req.body || {};
    if (!l.bedrooms || !l.bathrooms || !l.type) {
      return next(errorHandler(400, "Fill in type, bedrooms and bathrooms first"));
    }
    const result = await withFallback(
      "describe",
      async () => {
        const out = await generateStructured({
          schema: DescriptionResult,
          system:
            "You write property listings that are warm, specific and honest. Use only the facts given; never invent " +
            "amenities, distances or neighbourhood claims. Plain language, no ALL CAPS, no emojis.",
          prompt: `Write a listing title and description from these facts:\n${listingFacts(l)}`,
        });
        return { ...out, name: out.name.slice(0, 62) };
      },
      () => templateDescription(l)
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
};

// ---------- 3. Price suggestion ----------

const PriceResult = z.object({
  suggestedPrice: z.number(),
  low: z.number(),
  high: z.number(),
  rationale: z.string().describe("Two or three sentences explaining the suggestion"),
});

export const aiPrice = async (req, res, next) => {
  try {
    const l = req.body || {};
    if (!["rent", "sale"].includes(l.type) || !l.bedrooms) {
      return next(errorHandler(400, "Choose rent or sale and set bedrooms first"));
    }
    const stats = await comparableStats({ type: l.type, bedrooms: l.bedrooms });

    const result = await withFallback(
      "price",
      async () =>
        generateStructured({
          schema: PriceResult,
          system:
            "You help owners price property listings. Base the suggestion on the comparable listings data provided " +
            "and the home's features. If there are few comparables, say so and give a wider range. Prices in US dollars.",
          prompt:
            `Home:\n${listingFacts(l)}\n\nComparable listings on the site (${stats.count} found, same type, similar bedrooms): ` +
            (stats.count
              ? `median $${stats.median}, lowest $${stats.min}, highest $${stats.max}.`
              : "none yet.") +
            `\n\nSuggest a ${l.type === "rent" ? "monthly rent" : "sale price"}.`,
        }),
      () => {
        if (!stats.median) {
          return {
            suggestedPrice: null,
            low: null,
            high: null,
            rationale: "There aren't enough similar listings yet to suggest a price.",
          };
        }
        const bump = (l.furnished ? 0.08 : 0) + (l.parking ? 0.04 : 0);
        const suggested = Math.round(stats.median * (1 + bump));
        return {
          suggestedPrice: suggested,
          low: Math.round(suggested * 0.9),
          high: Math.round(suggested * 1.1),
          rationale: `Based on ${stats.count} similar ${l.type === "rent" ? "rentals" : "homes for sale"} (median $${stats.median.toLocaleString("en-US")})${bump ? ", adjusted up for furnishing and parking" : ""}.`,
        };
      }
    );
    res.json({ ...result, comparables: stats });
  } catch (error) {
    next(error);
  }
};

// ---------- 4. Listing insights ----------

const InsightsResult = z.object({
  summary: z.string().describe("One or two sentences"),
  highlights: z.array(z.string()).describe("2 to 4 strengths"),
  considerations: z.array(z.string()).describe("1 to 3 things a buyer or renter should check"),
  bestFor: z.string().describe("Who this home suits, a few words"),
  priceVerdict: z.enum(["great value", "fair", "premium"]),
});

const insightsCache = new Map();

export const aiInsights = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return next(errorHandler(404, "Listing not found"));
    const listing = await Listing.findById(req.params.id);
    if (!listing) return next(errorHandler(404, "Listing not found"));

    const cacheKey = `${listing._id}:${listing.updatedAt?.getTime()}`;
    if (insightsCache.has(cacheKey)) return res.json(insightsCache.get(cacheKey));

    const stats = await comparableStats({
      type: listing.type,
      bedrooms: listing.bedrooms,
      excludeId: listing._id,
    });

    const result = await withFallback(
      "insights",
      async () =>
        generateStructured({
          schema: InsightsResult,
          system:
            "You give home-seekers a quick, balanced read on a property listing. Use only the facts given. " +
            "Judge the price against the comparables; if there are none, call it 'fair'.",
          prompt:
            `Listing:\n${listingFacts(listing)}\n\nComparables (${stats.count}): ` +
            (stats.count ? `median $${stats.median}, range $${stats.min}-$${stats.max}.` : "none."),
        }),
      () => ruleInsights(listing, stats)
    );

    const payload = { ...result, comparables: stats };
    if (result.ai) insightsCache.set(cacheKey, payload);
    res.json(payload);
  } catch (error) {
    next(error);
  }
};

// ---------- 5. Chat assistant ----------

const searchTool = {
  name: "search_listings",
  description:
    "Search PlotNest's property listings. Returns up to 6 matches as JSON with id, name, address, type, price, bedrooms, bathrooms, furnished, parking and offer.",
  input_schema: {
    type: "object",
    properties: {
      searchTerm: { type: "string", description: "Place name or keyword" },
      type: { type: "string", enum: ["rent", "sale"] },
      bedrooms: { type: "integer", description: "Minimum bedrooms" },
      maxPrice: { type: "number" },
      minPrice: { type: "number" },
      furnished: { type: "boolean", description: "true to require furnished" },
      parking: { type: "boolean", description: "true to require parking" },
      offer: { type: "boolean", description: "true for discounted listings only" },
    },
    additionalProperties: false,
  },
};

const summarizeListing = (l) => ({
  id: String(l._id),
  name: l.name,
  address: l.address,
  type: l.type,
  price: l.offer ? l.discountPrice : l.regularPrice,
  bedrooms: l.bedrooms,
  bathrooms: l.bathrooms,
  furnished: l.furnished,
  parking: l.parking,
  offer: l.offer,
});

export const aiChat = async (req, res, next) => {
  try {
    const raw = Array.isArray(req.body.messages) ? req.body.messages : [];
    const messages = raw
      .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
      .slice(-12)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
    if (!messages.length || messages[messages.length - 1].role !== "user") {
      return next(errorHandler(400, "Send a message to start chatting"));
    }
    while (messages[0].role !== "user") messages.shift();

    const found = new Map();
    const runSearch = async (params) => {
      const { filter, sort } = buildListingQuery({ ...cleanFilters(params), limit: 6 });
      const results = await Listing.find(filter).sort(sort).limit(6);
      results.forEach((l) => found.set(String(l._id), l));
      return results;
    };

    const result = await withFallback(
      "chat",
      async () => {
        const reply = await runToolConversation({
          system:
            "You are Nesty, PlotNest's friendly property assistant. Help people find homes to rent or buy and answer " +
            "general questions about renting, buying and listing property. Use search_listings to look up real listings; " +
            "never invent listings, prices or addresses. Mention listings by name with their price. Keep replies short " +
            "(under 120 words) and use plain text without markdown headings. If nothing matches, suggest loosening a filter. " +
            "To list a property, users sign in and click 'List your property'.",
          messages,
          tools: [searchTool],
          runTool: async (name, input) => {
            if (name !== "search_listings") throw new Error(`Unknown tool ${name}`);
            const results = await runSearch(input || {});
            return JSON.stringify(results.map(summarizeListing));
          },
        });
        return { reply };
      },
      async () => {
        const last = messages[messages.length - 1].content;
        const lower = last.toLowerCase();
        if (/\b(list|post|add|advertise|sell)\b.*\b(my|a)\b.*\b(property|home|house|flat|place)\b/.test(lower)) {
          return {
            reply:
              "To list a property, sign in, then click \"List your property\" on the home page (or \"New listing\" in your profile). Add photos and the basics, and use \"Write title & description\" and \"Suggest a price\" to fill in the rest.",
          };
        }
        if (/\b(contact|message|reach)\b.*\b(owner|landlord|seller)\b/.test(lower)) {
          return {
            reply: "Open any listing and click \"Contact owner\" (you'll need to be signed in). It opens an email to the owner with a message you can edit.",
          };
        }
        if (/^(hi|hello|hey|salam|assalam)/.test(lower)) {
          return { reply: "Hi! Tell me the area, budget and number of bedrooms you want, and I'll find matching homes." };
        }
        const filters = parseSearchQuery(last);
        const results = await runSearch(filters);
        if (!results.length) {
          return {
            reply: `I couldn't find any ${describeFilters(filters).replace(/^Homes /, "homes ")}. Try a different area or a higher budget.`,
          };
        }
        const lines = results
          .slice(0, 3)
          .map((l) => `• ${l.name}: $${(l.offer ? l.discountPrice : l.regularPrice).toLocaleString("en-US")}${l.type === "rent" ? "/month" : ""}, ${l.bedrooms} bed, ${l.address}`);
        return { reply: `Here's what I found:\n${lines.join("\n")}` };
      }
    );

    res.json({ ...result, listings: [...found.values()].slice(0, 6) });
  } catch (error) {
    next(error);
  }
};

export const aiStatus = (req, res) => {
  res.json({ enabled: aiEnabled() });
};
