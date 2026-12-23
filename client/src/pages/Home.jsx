import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaArrowRight, FaMagic, FaSearch } from "react-icons/fa";
import ListiningItem from "../components/ListiningItem";
import { api } from "../lib/api";

const img = (id, w = 1200) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

const fetchListings = async (query) => {
  try {
    const data = await api(`/api/listing/get?${query}`);
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.log(error);
    return [];
  }
};

const TABS = [
  { id: "sale", label: "Buy", placeholder: "Search by city, area or address" },
  { id: "rent", label: "Rent", placeholder: "Search by city, area or address" },
  { id: "ai", label: "Ask AI", placeholder: "e.g. furnished 2 bed to rent in Lahore under $1,500" },
];

const CITIES = ["Lahore", "Karachi", "Islamabad"];

const paths = [
  {
    title: "Buy a home",
    text: "Houses, apartments and plots for sale, with prices and photos straight from the owner.",
    cta: "Browse homes",
    to: "/search?type=sale",
    image: img("1512917774080-9991f1c4c750", 800),
  },
  {
    title: "Rent a home",
    text: "Filter rentals by budget, bedrooms, furnishing and parking, then message the landlord.",
    cta: "Find rentals",
    to: "/search?type=rent",
    image: img("1522708323590-d24dbb6b0267", 800),
  },
  {
    title: "Sell or rent out",
    text: "Post a listing in a few minutes. We'll draft the description and suggest a fair price.",
    cta: "List your property",
    to: "/create-listing",
    image: img("1600596542815-ffad4c1539a9", 800),
  },
];

const SkeletonCard = () => (
  <div>
    <div className="skeleton aspect-[4/3] rounded-xl" />
    <div className="skeleton mt-3 h-6 w-1/3" />
    <div className="skeleton mt-2 h-4 w-2/3" />
    <div className="skeleton mt-2 h-4 w-1/2" />
  </div>
);

const ListingRow = ({ title, linkText, linkTo, listings, loading }) => {
  if (!loading && listings.length === 0) return null;
  return (
    <section className="page py-10">
      <div className="mb-5 flex items-end justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        <Link to={linkTo} className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
          {linkText} <FaArrowRight className="text-xs" />
        </Link>
      </div>
      <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {loading
          ? [1, 2, 3, 4].map((i) => <SkeletonCard key={i} />)
          : listings.map((listing) => <ListiningItem listing={listing} key={listing._id} />)}
      </div>
    </section>
  );
};

const Home = () => {
  const [offerListings, setOfferListings] = useState([]);
  const [saleListings, setSaleListings] = useState([]);
  const [rentListings, setRentListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [tab, setTab] = useState("sale");
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      const [offers, rents, sales] = await Promise.all([
        fetchListings("offer=true&limit=4"),
        fetchListings("type=rent&limit=4"),
        fetchListings("type=sale&limit=4"),
      ]);
      setOfferListings(offers);
      setRentListings(rents);
      setSaleListings(sales);
      setLoading(false);
    };
    load();
    api("/api/listing/stats").then(setStats).catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const text = searchTerm.trim();
    if (tab === "ai") {
      navigate(text ? `/search?ai=${encodeURIComponent(text)}` : "/search");
      return;
    }
    const params = new URLSearchParams({ type: tab });
    if (text) params.set("searchTerm", text);
    navigate(`/search?${params.toString()}`);
  };

  const totalListings = offerListings.length + rentListings.length + saleListings.length;
  const current = TABS.find((t) => t.id === tab);

  return (
    <div>
      {/* Hero */}
      <section className="relative isolate">
        <img
          src={img("1564013799919-ab600027ffc6", 2000)}
          alt=""
          className="absolute inset-0 -z-10 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/65 via-black/35 to-black/10" />
        <div className="page flex min-h-[520px] flex-col justify-center py-16 lg:min-h-[560px]">
          <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl">
            Homes for sale and rent, listed by their owners.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-white/90">
            {stats
              ? `${stats.total} homes across Lahore, Karachi and Islamabad. ${stats.forRent} to rent, ${stats.forSale} for sale.`
              : "Search homes across Lahore, Karachi and Islamabad."}
          </p>

          <div className="mt-8 w-full max-w-2xl">
            <div className="flex gap-1" role="tablist" aria-label="Search type">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-t-lg px-5 py-2.5 text-sm font-semibold transition-colors ${
                    tab === t.id ? "bg-white text-ink" : "bg-black/40 text-white hover:bg-black/55"
                  }`}
                >
                  {t.id === "ai" && <FaMagic className="text-xs" />}
                  {t.label}
                </button>
              ))}
            </div>
            <form onSubmit={handleSearch} className="flex gap-2 rounded-b-lg rounded-tr-lg bg-white p-2 shadow-xl">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label={tab === "ai" ? "Describe the home you want" : "City, area or address"}
                placeholder={current.placeholder}
                className="h-12 min-w-0 flex-1 rounded-md px-3 text-base text-ink placeholder:text-neutral-500 focus:outline-none"
              />
              <button type="submit" className="btn-primary h-12 px-6 text-[15px]">
                <FaSearch />
                <span className="hidden sm:inline">Search</span>
              </button>
            </form>
            <p className="mt-3 text-sm text-white/85">
              {tab === "ai"
                ? "Describe the home in your own words. AI turns it into filters."
                : (
                  <>
                    Popular:{" "}
                    {CITIES.map((c, i) => (
                      <span key={c}>
                        {i > 0 && ", "}
                        <Link to={`/search?type=${tab}&searchTerm=${c.toLowerCase()}`} className="font-semibold text-white underline-offset-2 hover:underline">
                          {c}
                        </Link>
                      </span>
                    ))}
                  </>
                )}
            </p>
          </div>
        </div>
      </section>

      {/* Listings */}
      <div className="pt-4">
        <ListingRow title="Price cuts" linkText="See all price cuts" linkTo="/search?offer=true" listings={offerListings} loading={loading} />
        <ListingRow title="New rentals" linkText="See all rentals" linkTo="/search?type=rent" listings={rentListings} loading={loading} />
        <ListingRow title="Homes for sale" linkText="See all homes for sale" linkTo="/search?type=sale" listings={saleListings} loading={loading} />

        {!loading && totalListings === 0 && (
          <div className="page py-16">
            <div className="card px-6 py-14 text-center">
              <h2 className="text-xl font-bold">No homes listed yet</h2>
              <p className="mt-2 text-neutral-600">Be the first to list a property on PlotNest.</p>
              <Link to="/create-listing" className="btn-primary mt-6">
                List your property
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Buy / Rent / Sell */}
      <section className="page py-14">
        <div className="grid gap-6 md:grid-cols-3">
          {paths.map((p) => (
            <Link key={p.title} to={p.to} className="group card overflow-hidden transition-shadow hover:shadow-lg">
              <div className="aspect-[16/9] overflow-hidden bg-neutral-100">
                <img src={p.image} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold">{p.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-neutral-600">{p.text}</p>
                <span className="btn-outline mt-5 group-hover:border-ink">{p.cta}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* AI tools */}
      <section className="border-y border-neutral-200 bg-neutral-50">
        <div className="page grid items-center gap-12 py-16 lg:grid-cols-2">
          <div>
            <p className="eyebrow text-brand-700">Built into PlotNest</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight">Search the way you'd describe it to a friend.</h2>
            <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-neutral-600">
              Type what you want in plain words and PlotNest fills in the filters. Not sure where to start?
              Ask Nesty, our assistant, and it will pull matching homes from the live listings.
            </p>
            <ul className="mt-6 space-y-3 text-[15px]">
              {[
                ["AI search", "Turns a sentence into type, budget, bedrooms and amenities."],
                ["Listing insights", "Every home gets highlights, things to check and a price verdict."],
                ["Listing writer", "Owners get a title, description and suggested price in one click."],
              ].map(([t, d]) => (
                <li key={t} className="flex gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-700" />
                  <span>
                    <b className="font-semibold">{t}.</b> <span className="text-neutral-600">{d}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={() => window.dispatchEvent(new Event("plotnest:open-chat"))} className="btn-dark">
                Ask Nesty
              </button>
              <Link to="/search?ai=furnished%202%20bed%20for%20rent%20in%20Lahore" className="btn-outline">
                Try an AI search
              </Link>
            </div>
          </div>

          <div className="card p-5 shadow-sm">
            <div className="flex items-center gap-3 rounded-lg border border-neutral-300 px-4 py-3">
              <FaMagic className="text-brand-700" />
              <p className="text-[15px]">furnished 2 bed for rent in Lahore under $1,500</p>
            </div>
            <p className="eyebrow mt-5">Becomes</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {["For rent", "Lahore", "2+ bedrooms", "Furnished", "Up to $1,500"].map((f) => (
                <span key={f} className="chip chip-on pointer-events-none">{f}</span>
              ))}
            </div>
            <div className="mt-5 border-t border-neutral-200 pt-5">
              <p className="eyebrow">Price verdict</p>
              <div className="mt-2 flex items-center justify-between">
                <p className="text-[15px]">Sunny 2-Bed Apartment in DHA</p>
                <span className="tag bg-brand-50 text-brand-800">Great value</span>
              </div>
              <p className="mt-1 text-sm text-neutral-500">Compared with similar rentals nearby</p>
            </div>
          </div>
        </div>
      </section>

      {/* Owner CTA */}
      <section className="page py-16">
        <div className="grid overflow-hidden rounded-xl bg-brand-900 text-white md:grid-cols-2">
          <img src={img("1600585154340-be6161a56a0c", 1200)} alt="" loading="lazy" className="h-64 w-full object-cover md:h-full" />
          <div className="p-8 sm:p-12">
            <h2 className="text-3xl font-bold tracking-tight">Have a property to sell or rent out?</h2>
            <p className="mt-3 text-[17px] leading-relaxed text-white/80">
              Listing is free. Add photos and the basics, and buyers and tenants contact you directly.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/create-listing" className="btn bg-white text-ink hover:bg-neutral-100">
                List your property
              </Link>
              <Link to="/all-listings" className="btn border border-white/40 text-white hover:bg-white/10">
                Browse all homes
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
