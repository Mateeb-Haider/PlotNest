import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaChevronDown, FaMagic, FaSearch, FaTimes } from "react-icons/fa";
import ListiningItem from "../components/ListiningItem";
import Spinner from "../components/Spinner";
import { api } from "../lib/api";

const PAGE_SIZE = 9;
const FILTER_KEYS = ["searchTerm", "type", "parking", "furnished", "offer", "sort", "order", "minPrice", "maxPrice", "bedrooms", "bathrooms"];

const readFilters = (search) => {
  const p = new URLSearchParams(search);
  return {
    searchTerm: p.get("searchTerm") || "",
    type: p.get("type") || "all",
    parking: p.get("parking") === "true",
    furnished: p.get("furnished") === "true",
    offer: p.get("offer") === "true",
    sort: p.get("sort") || "createdAt",
    order: p.get("order") || "desc",
    minPrice: p.get("minPrice") || "",
    maxPrice: p.get("maxPrice") || "",
    bedrooms: p.get("bedrooms") || "",
    bathrooms: p.get("bathrooms") || "",
  };
};

const toQuery = (filters) => {
  const p = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const v = filters[key];
    if (v === "" || v === false || v === undefined || v === null) continue;
    if (key === "type" && v === "all") continue;
    if (key === "sort" && v === "createdAt" && filters.order === "desc") continue;
    if (key === "order" && v === "desc" && filters.sort === "createdAt") continue;
    p.set(key, String(v));
  }
  return p.toString();
};

const SkeletonCard = () => (
  <div>
    <div className="skeleton aspect-[4/3] rounded-xl" />
    <div className="skeleton mt-3 h-6 w-1/3" />
    <div className="skeleton mt-2 h-4 w-2/3" />
    <div className="skeleton mt-2 h-4 w-1/2" />
  </div>
);

const Chip = ({ active, children, onClick }) => (
  <button type="button" onClick={onClick} aria-pressed={active} className={`chip ${active ? "chip-on" : ""}`}>
    {children}
  </button>
);

// Pill button that opens a small panel, like the filter menus on most property portals.
const Dropdown = ({ label, active, children, align = "left" }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (e.type === "keydown" ? e.key === "Escape" : !ref.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className={`chip ${active ? "chip-on" : ""}`}>
        {label} <FaChevronDown className={`text-[10px] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className={`absolute z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-neutral-200 bg-white p-4 shadow-[0_8px_30px_rgba(0,0,0,0.12)] ${align === "right" ? "right-0" : "left-0"}`}>
          {children}
        </div>
      )}
    </div>
  );
};

const money = (v) => `$${Number(v).toLocaleString("en-US")}`;

const Search = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const filters = useMemo(() => readFilters(location.search), [location.search]);
  const aiQueryFromUrl = new URLSearchParams(location.search).get("ai") || "";

  const [draft, setDraft] = useState(filters);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [error, setError] = useState(null);
  const [aiQuery, setAiQuery] = useState(aiQueryFromUrl);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState(null);

  const apply = (next) => {
    const merged = { ...filters, ...next };
    navigate(`/search?${toQuery(merged)}`);
  };

  // Keep text/number inputs in sync when the URL changes.
  useEffect(() => setDraft(filters), [filters]);

  // Debounce typing in the keyword and price fields.
  useEffect(() => {
    const changed = ["searchTerm", "minPrice", "maxPrice"].some((k) => draft[k] !== filters[k]);
    if (!changed) return;
    const t = setTimeout(() => apply({ searchTerm: draft.searchTerm, minPrice: draft.minPrice, maxPrice: draft.maxPrice }), 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.searchTerm, draft.minPrice, draft.maxPrice]);

  // Fetch whenever the filters in the URL change.
  useEffect(() => {
    if (aiQueryFromUrl) return; // the AI effect below turns it into filters first
    const controller = new AbortController();
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const query = toQuery(filters);
        const data = await api(`/api/listing/get?${query}${query ? "&" : ""}limit=${PAGE_SIZE + 1}`, {
          signal: controller.signal,
        });
        setShowMore(data.length > PAGE_SIZE);
        setListings(data.slice(0, PAGE_SIZE));
      } catch (err) {
        if (err.name !== "AbortError") setError(err.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    run();
    return () => controller.abort();
  }, [filters, aiQueryFromUrl]);

  const runAiSearch = async (text) => {
    const q = text.trim();
    if (!q) return;
    setAiLoading(true);
    setError(null);
    try {
      const data = await api("/api/ai/search", { method: "POST", body: { query: q } });
      setAiSummary({ text: data.summary, ai: data.ai, query: q });
      const next = { ...readFilters(""), ...data.filters };
      if (!data.filters.type) next.type = "all";
      navigate(`/search?${toQuery(next)}`, { replace: !!aiQueryFromUrl });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    } finally {
      setAiLoading(false);
    }
  };

  // Arriving with ?ai=... (from the home page hero) runs the AI search once.
  useEffect(() => {
    if (aiQueryFromUrl) {
      setAiQuery(aiQueryFromUrl);
      runAiSearch(aiQueryFromUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiQueryFromUrl]);

  const onShowMoreClick = async () => {
    setLoadingMore(true);
    try {
      const query = toQuery(filters);
      const data = await api(
        `/api/listing/get?${query}${query ? "&" : ""}startIndex=${listings.length}&limit=${PAGE_SIZE + 1}`
      );
      setShowMore(data.length > PAGE_SIZE);
      setListings((prev) => [...prev, ...data.slice(0, PAGE_SIZE)]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMore(false);
    }
  };

  const activeCount = FILTER_KEYS.filter((k) => {
    if (k === "sort" || k === "order") return false;
    if (k === "type") return filters.type !== "all";
    return filters[k] !== "" && filters[k] !== false;
  }).length;

  const priceLabel =
    filters.minPrice && filters.maxPrice
      ? `${money(filters.minPrice)} – ${money(filters.maxPrice)}`
      : filters.minPrice
        ? `${money(filters.minPrice)}+`
        : filters.maxPrice
          ? `Up to ${money(filters.maxPrice)}`
          : "Price";
  const moreCount = [filters.parking, filters.furnished, filters.offer, filters.bathrooms].filter(Boolean).length;
  const heading =
    filters.type === "rent" ? "Homes for rent" : filters.type === "sale" ? "Homes for sale" : "Homes for sale and rent";

  return (
    <div>
      {/* Search and filter bar */}
      <div className="z-20 border-b border-neutral-200 bg-white sm:sticky sm:top-16">
        <div className="page flex flex-wrap items-center gap-2 py-3">
          <div className="relative w-full sm:w-64">
            <FaSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] text-neutral-500" />
            <input
              id="searchTerm"
              type="text"
              placeholder="City, area or keyword"
              aria-label="City, area or keyword"
              className="input h-9 rounded-full pl-9 text-sm"
              value={draft.searchTerm}
              onChange={(e) => setDraft({ ...draft, searchTerm: e.target.value })}
            />
          </div>

          <div className="flex rounded-full border border-neutral-300 p-0.5" role="group" aria-label="Listing type">
            {[["all", "All"], ["sale", "Buy"], ["rent", "Rent"]].map(([v, label]) => (
              <button
                key={v}
                type="button"
                aria-pressed={filters.type === v}
                onClick={() => apply({ type: v })}
                className={`h-8 rounded-full px-3.5 text-[13px] font-medium transition-colors ${
                  filters.type === v ? "bg-ink text-white" : "text-ink hover:bg-neutral-100"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <Dropdown label={priceLabel} active={!!(filters.minPrice || filters.maxPrice)}>
            <p className="label">Price range ($)</p>
            <div className="flex items-center gap-2">
              <input type="number" min="0" placeholder="No min" aria-label="Minimum price" className="input h-10 text-sm" value={draft.minPrice} onChange={(e) => setDraft({ ...draft, minPrice: e.target.value })} />
              <span className="text-neutral-400">–</span>
              <input type="number" min="0" placeholder="No max" aria-label="Maximum price" className="input h-10 text-sm" value={draft.maxPrice} onChange={(e) => setDraft({ ...draft, maxPrice: e.target.value })} />
            </div>
          </Dropdown>

          <Dropdown label={filters.bedrooms ? `${filters.bedrooms}+ beds` : "Beds"} active={!!filters.bedrooms}>
            <p className="label">Bedrooms</p>
            <div className="flex overflow-hidden rounded-lg border border-neutral-300">
              {["", "1", "2", "3", "4"].map((n) => (
                <button
                  key={n || "any"}
                  type="button"
                  aria-pressed={filters.bedrooms === n}
                  onClick={() => apply({ bedrooms: n })}
                  className={`h-10 flex-1 border-l border-neutral-300 text-sm font-medium first:border-0 ${
                    filters.bedrooms === n ? "bg-ink text-white" : "hover:bg-neutral-100"
                  }`}
                >
                  {n ? `${n}+` : "Any"}
                </button>
              ))}
            </div>
          </Dropdown>

          <Dropdown label={moreCount ? `More (${moreCount})` : "More"} active={moreCount > 0}>
            <p className="label">Bathrooms</p>
            <div className="flex overflow-hidden rounded-lg border border-neutral-300">
              {["", "1", "2", "3"].map((n) => (
                <button
                  key={n || "any"}
                  type="button"
                  aria-pressed={filters.bathrooms === n}
                  onClick={() => apply({ bathrooms: n })}
                  className={`h-10 flex-1 border-l border-neutral-300 text-sm font-medium first:border-0 ${
                    filters.bathrooms === n ? "bg-ink text-white" : "hover:bg-neutral-100"
                  }`}
                >
                  {n ? `${n}+` : "Any"}
                </button>
              ))}
            </div>
            <p className="label mt-4">Features</p>
            <div className="flex flex-wrap gap-2">
              <Chip active={filters.parking} onClick={() => apply({ parking: !filters.parking })}>Parking</Chip>
              <Chip active={filters.furnished} onClick={() => apply({ furnished: !filters.furnished })}>Furnished</Chip>
              <Chip active={filters.offer} onClick={() => apply({ offer: !filters.offer })}>Price cut</Chip>
            </div>
          </Dropdown>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setAiSummary(null);
                setAiQuery("");
                navigate("/search");
              }}
              className="h-9 px-2 text-[13px] font-semibold text-ink underline underline-offset-2 hover:text-neutral-600"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="page py-6">
        {/* AI search */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runAiSearch(aiQuery);
          }}
          className="flex items-center gap-2 rounded-xl border border-neutral-300 bg-white p-1.5 pl-4 focus-within:border-ink"
        >
          <FaMagic className="shrink-0 text-brand-700" />
          <input
            value={aiQuery}
            onChange={(e) => setAiQuery(e.target.value)}
            placeholder='Describe it instead, e.g. "3 bed house to buy with parking under $300k"'
            aria-label="Describe what you're looking for"
            className="h-10 min-w-0 flex-1 bg-transparent text-[15px] placeholder:text-neutral-500 focus:outline-none"
          />
          <button disabled={aiLoading || !aiQuery.trim()} className="btn-primary btn-sm h-10">
            {aiLoading ? <Spinner className="h-4 w-4" /> : <FaMagic className="text-xs" />}
            <span className="hidden sm:inline">Ask AI</span>
          </button>
        </form>
        {aiSummary && (
          <div className="mt-3 flex items-start gap-2 text-sm text-neutral-700">
            <span className="tag mt-0.5 bg-brand-50 text-brand-800">{aiSummary.ai ? "AI" : "Matched"}</span>
            <p className="flex-1">{aiSummary.text}</p>
            <button onClick={() => setAiSummary(null)} aria-label="Hide summary" className="p-1 text-neutral-400 hover:text-ink">
              <FaTimes className="text-xs" />
            </button>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{heading}</h1>
            <p className="mt-0.5 text-sm text-neutral-600">
              {loading ? "Searching…" : `${listings.length}${showMore ? "+" : ""} ${listings.length === 1 ? "home" : "homes"}`}
              {filters.searchTerm && ` matching “${filters.searchTerm}”`}
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <span className="text-neutral-600">Sort:</span>
            <select
              aria-label="Sort listings"
              value={`${filters.sort}_${filters.order}`}
              onChange={(e) => {
                const [sort, order] = e.target.value.split("_");
                apply({ sort, order });
              }}
              className="cursor-pointer bg-transparent font-semibold focus:outline-none"
            >
              <option value="createdAt_desc">Newest</option>
              <option value="createdAt_asc">Oldest</option>
              <option value="regularPrice_asc">Price (low to high)</option>
              <option value="regularPrice_desc">Price (high to low)</option>
              <option value="bedrooms_desc">Bedrooms</option>
            </select>
          </label>
        </div>

        {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <div className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? [1, 2, 3, 4, 5, 6].map((i) => <SkeletonCard key={i} />)
            : listings.map((listing) => <ListiningItem key={listing._id} listing={listing} />)}
        </div>

        {!loading && !error && listings.length === 0 && (
          <div className="card mt-2 px-6 py-14 text-center">
            <p className="text-lg font-semibold">No homes match these filters</p>
            <p className="mt-1 text-neutral-600">Try removing a filter or widening your price range.</p>
            {activeCount > 0 && (
              <button onClick={() => navigate("/search")} className="btn-outline mt-6">
                Reset filters
              </button>
            )}
          </div>
        )}

        {showMore && !loading && (
          <div className="mt-12 flex justify-center">
            <button onClick={onShowMoreClick} disabled={loadingMore} className="btn-outline px-8">
              {loadingMore && <Spinner className="h-4 w-4" />} Show more homes
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Search;
